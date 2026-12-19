import type {
  EfficiencyPoint,
  EnergyLog,
  ExpenseLog,
  MaintenanceEvaluation,
  MaintenanceRule,
  TcoComparisonInput,
  TcoComparisonResult,
  TcoYearPoint,
  Vehicle,
  VehicleMetrics,
} from "./types";

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function parseDate(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00`);
}

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Menghitung efisiensi dengan metode FULL-TO-FULL agar akurat
 * walaupun user sesekali melakukan pengisian parsial (tidak penuh).
 */
export function calculateEfficiencyHistory(logs: EnergyLog[]): EfficiencyPoint[] {
  const sorted = [...logs].sort((a, b) => a.odometerKm - b.odometerKm);
  const points: EfficiencyPoint[] = [];

  let lastFullOdo: number | null = null;
  let accumulatedVolume = 0;
  let accumulatedCost = 0;

  for (const log of sorted) {
    if (lastFullOdo === null) {
      if (log.isFullTank) {
        lastFullOdo = log.odometerKm;
        accumulatedVolume = 0;
        accumulatedCost = 0;
      }
      continue;
    }

    accumulatedVolume += log.volume;
    accumulatedCost += log.totalCost;

    if (log.isFullTank) {
      const distanceKm = log.odometerKm - lastFullOdo;
      if (distanceKm > 0 && accumulatedVolume > 0) {
        points.push({
          logId: log.id,
          date: log.date,
          odometerKm: log.odometerKm,
          distanceKm,
          volumeUsed: Number(accumulatedVolume.toFixed(2)),
          efficiency: Number((distanceKm / accumulatedVolume).toFixed(2)),
          costPerKm: Math.round(accumulatedCost / distanceKm),
        });
      }
      lastFullOdo = log.odometerKm;
      accumulatedVolume = 0;
      accumulatedCost = 0;
    }
  }

  return points;
}

/**
 * Menghitung rata-rata jarak tempuh harian berdasarkan rentang log odometer.
 */
export function calculateAvgDailyKm(logs: EnergyLog[], fallback = 35): number {
  if (logs.length < 2) return fallback;
  const sorted = [...logs].sort((a, b) => a.odometerKm - b.odometerKm);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const distance = last.odometerKm - first.odometerKm;
  const days = Math.max(
    1,
    Math.round((parseDate(last.date).getTime() - parseDate(first.date).getTime()) / MS_PER_DAY)
  );
  const avg = distance / days;
  return avg > 0 && Number.isFinite(avg) ? Number(avg.toFixed(1)) : fallback;
}

/**
 * Menghitung seluruh metrik TCO, efisiensi, dan deteksi anomali untuk satu kendaraan.
 */
export function calculateVehicleMetrics(
  vehicle: Vehicle,
  allEnergyLogs: EnergyLog[],
  allExpenseLogs: ExpenseLog[]
): VehicleMetrics {
  const energyLogs = allEnergyLogs
    .filter((l) => l.vehicleId === vehicle.id)
    .sort((a, b) => a.odometerKm - b.odometerKm);
  const expenseLogs = allExpenseLogs.filter((l) => l.vehicleId === vehicle.id);

  const isEv = vehicle.powertrain === "EV";
  const efficiencyHistory = calculateEfficiencyHistory(energyLogs);

  const totalEnergyCost = energyLogs.reduce((sum, l) => sum + l.totalCost, 0);
  const totalExpenseCost = expenseLogs.reduce((sum, l) => sum + l.cost, 0);
  const totalVolume = Number(
    energyLogs.reduce((sum, l) => sum + l.volume, 0).toFixed(2)
  );

  const totalDistanceTrackedKm =
    energyLogs.length >= 2
      ? energyLogs[energyLogs.length - 1].odometerKm - energyLogs[0].odometerKm
      : 0;

  const avgEfficiency =
    efficiencyHistory.length > 0
      ? Number(
          (
            efficiencyHistory.reduce((s, p) => s + p.efficiency, 0) /
            efficiencyHistory.length
          ).toFixed(2)
        )
      : null;

  const recentEfficiency =
    efficiencyHistory.length > 0
      ? efficiencyHistory[efficiencyHistory.length - 1].efficiency
      : null;

  // Deteksi anomali: efisiensi terakhir turun > 12% dari rata-rata historis
  let efficiencyDropPercent: number | null = null;
  let hasEfficiencyAnomaly = false;
  if (avgEfficiency && recentEfficiency && efficiencyHistory.length >= 3) {
    const drop = ((avgEfficiency - recentEfficiency) / avgEfficiency) * 100;
    efficiencyDropPercent = Number(drop.toFixed(1));
    hasEfficiencyAnomaly = drop >= 12;
  }

  const allDates = [
    ...energyLogs.map((l) => l.date),
    ...expenseLogs.map((l) => l.date),
  ].sort();

  let monthsTracked = 1;
  if (allDates.length >= 2) {
    const spanDays = Math.max(
      1,
      (parseDate(allDates[allDates.length - 1]).getTime() -
        parseDate(allDates[0]).getTime()) /
        MS_PER_DAY
    );
    monthsTracked = Math.max(1, spanDays / 30);
  }

  const totalOperatingCost = totalEnergyCost + totalExpenseCost;
  const monthlyAvgCost = Math.round(totalOperatingCost / monthsTracked);
  const costPerKm =
    totalDistanceTrackedKm > 0
      ? Math.round(totalOperatingCost / totalDistanceTrackedKm)
      : null;

  const depreciation = Math.max(
    0,
    vehicle.purchasePrice - vehicle.estimatedResaleValue
  );
  const tcoTotal = depreciation + totalEnergyCost + totalExpenseCost;

  return {
    totalEnergyCost,
    totalExpenseCost,
    totalVolume,
    totalDistanceTrackedKm,
    avgEfficiency,
    recentEfficiency,
    efficiencyDropPercent,
    hasEfficiencyAnomaly,
    costPerKm,
    monthlyAvgCost,
    depreciation,
    tcoTotal,
    avgDailyKm: calculateAvgDailyKm(energyLogs),
    efficiencyUnit: isEv ? "km/kWh" : "km/L",
    volumeUnit: isEv ? "kWh" : "L",
    efficiencyHistory,
  };
}

/**
 * Evaluasi pengingat servis dual-trigger (berdasarkan KM ATAU Hari, mana yang tercapai duluan).
 */
export function evaluateMaintenanceRule(
  rule: MaintenanceRule,
  currentOdometerKm: number,
  avgDailyKm: number,
  todayIso: string = formatIsoDate(new Date())
): MaintenanceEvaluation {
  const nextDueKm = rule.lastDoneKm + rule.intervalKm;
  const remainingKm = nextDueKm - currentOdometerKm;

  const lastDate = parseDate(rule.lastDoneDate);
  const nextDate = new Date(lastDate.getTime() + rule.intervalDays * MS_PER_DAY);
  const today = parseDate(todayIso);
  const remainingDays = Math.ceil((nextDate.getTime() - today.getTime()) / MS_PER_DAY);

  const kmUsedRatio = Math.max(
    0,
    (currentOdometerKm - rule.lastDoneKm) / Math.max(1, rule.intervalKm)
  );
  const daysUsedRatio = Math.max(
    0,
    (today.getTime() - lastDate.getTime()) /
      MS_PER_DAY /
      Math.max(1, rule.intervalDays)
  );
  const progressPercent = Math.min(100, Math.round(Math.max(kmUsedRatio, daysUsedRatio) * 100));

  let status: MaintenanceEvaluation["status"] = "safe";
  if (remainingKm <= 0 || remainingDays <= 0) {
    status = "overdue";
  } else if (remainingKm <= Math.max(500, rule.intervalKm * 0.15) || remainingDays <= 30) {
    status = "soon";
  }

  let estimatedDueDateByKm: string | null = null;
  if (remainingKm > 0 && avgDailyKm > 0) {
    const estDays = Math.round(remainingKm / avgDailyKm);
    const estDate = new Date(today.getTime() + estDays * MS_PER_DAY);
    estimatedDueDateByKm = formatIsoDate(estDate);
  }

  return {
    rule,
    nextDueKm,
    remainingKm,
    nextDueDate: formatIsoDate(nextDate),
    remainingDays,
    estimatedDueDateByKm,
    status,
    progressPercent,
  };
}

/**
 * Simulasi komparasi TCO (Total Cost of Ownership) kendaraan ICE (Bensin) vs EV (Listrik)
 * lengkap dengan perhitungan Break-Even Point (titik impas).
 */
export function compareIceVsEvTco(input: TcoComparisonInput): TcoComparisonResult {
  const points: TcoYearPoint[] = [];

  const iceFinalResale = input.icePurchasePrice * (input.iceResalePercent / 100);
  const evFinalResale = input.evPurchasePrice * (input.evResalePercent / 100);

  const iceAnnualEnergy =
    (input.annualKm / Math.max(0.1, input.iceEfficiencyKmPerL)) * input.fuelPricePerL;
  const evAnnualEnergy =
    (input.annualKm / Math.max(0.1, input.evEfficiencyKmPerKwh)) *
    input.electricityPricePerKwh;

  const iceAnnualRunning =
    iceAnnualEnergy + input.iceAnnualMaintenance + input.iceAnnualTax;
  const evAnnualRunning =
    evAnnualEnergy + input.evAnnualMaintenance + input.evAnnualTax;

  let breakEvenYear: number | null = null;

  for (let year = 0; year <= input.years; year++) {
    const progress = input.years > 0 ? year / input.years : 1;
    const iceDepreciation = (input.icePurchasePrice - iceFinalResale) * progress;
    const evDepreciation = (input.evPurchasePrice - evFinalResale) * progress;

    // Total biaya bersih = depresiasi sampai tahun tersebut + biaya operasional kumulatif
    const iceNetCost = Math.round(iceDepreciation + iceAnnualRunning * year);
    const evNetCost = Math.round(evDepreciation + evAnnualRunning * year);

    const difference = iceNetCost - evNetCost;

    if (breakEvenYear === null && year > 0 && difference >= 0) {
      const prev = points[points.length - 1];
      if (prev && prev.difference < 0) {
        const fraction =
          Math.abs(prev.difference) / (Math.abs(prev.difference) + difference);
        breakEvenYear = Number((prev.year + fraction).toFixed(1));
      } else {
        breakEvenYear = year;
      }
    }

    points.push({
      year,
      iceCumulative: iceNetCost,
      evCumulative: evNetCost,
      difference,
    });
  }

  const last = points[points.length - 1];
  return {
    points,
    breakEvenYear,
    finalIceTotal: last.iceCumulative,
    finalEvTotal: last.evCumulative,
    totalSavingsWithEv: last.difference,
  };
}
