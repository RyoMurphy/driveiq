import { describe, expect, it } from "vitest";
import {
  calculateEfficiencyHistory,
  compareIceVsEvTco,
  evaluateMaintenanceRule,
} from "./calculations";
import type { EnergyLog, MaintenanceRule } from "./types";

describe("calculateEfficiencyHistory (full-to-full)", () => {
  it("handles partial fills between two full tanks accurately", () => {
    const logs: EnergyLog[] = [
      {
        id: "1",
        vehicleId: "v1",
        date: "2026-01-01",
        odometerKm: 10000,
        volume: 30,
        unitPrice: 12950,
        totalCost: 388500,
        isFullTank: true,
        energyLabel: "Pertamax",
      },
      {
        id: "2",
        vehicleId: "v1",
        date: "2026-01-10",
        odometerKm: 10200,
        volume: 10,
        unitPrice: 12950,
        totalCost: 129500,
        isFullTank: false,
        energyLabel: "Pertamax",
      },
      {
        id: "3",
        vehicleId: "v1",
        date: "2026-01-20",
        odometerKm: 10480,
        volume: 30,
        unitPrice: 12950,
        totalCost: 388500,
        isFullTank: true,
        energyLabel: "Pertamax",
      },
    ];

    const history = calculateEfficiencyHistory(logs);
    expect(history).toHaveLength(1);
    expect(history[0].distanceKm).toBe(480);
    expect(history[0].volumeUsed).toBe(40);
    expect(history[0].efficiency).toBe(12); // 480 / 40 = 12 km/L
  });
});

describe("evaluateMaintenanceRule (dual trigger)", () => {
  const baseRule: MaintenanceRule = {
    id: "r1",
    vehicleId: "v1",
    name: "Ganti Oli Mesin",
    intervalKm: 5000,
    intervalDays: 180,
    lastDoneKm: 40000,
    lastDoneDate: "2026-01-01",
    estimatedCost: 550000,
  };

  it("marks rule overdue when km limit is exceeded even if time remains", () => {
    const result = evaluateMaintenanceRule(baseRule, 45200, 40, "2026-03-01");
    expect(result.status).toBe("overdue");
    expect(result.remainingKm).toBe(-200);
  });

  it("marks rule soon when within 15% of km interval", () => {
    const result = evaluateMaintenanceRule(baseRule, 44600, 40, "2026-03-01");
    expect(result.status).toBe("soon");
    expect(result.remainingKm).toBe(400);
  });
});

describe("compareIceVsEvTco", () => {
  it("computes positive EV savings for high-mileage driving", () => {
    const result = compareIceVsEvTco({
      annualKm: 20000,
      years: 5,
      icePurchasePrice: 280_000_000,
      iceResalePercent: 60,
      iceEfficiencyKmPerL: 12,
      fuelPricePerL: 12_950,
      iceAnnualMaintenance: 4_500_000,
      iceAnnualTax: 3_500_000,
      evPurchasePrice: 380_000_000,
      evResalePercent: 55,
      evEfficiencyKmPerKwh: 7,
      electricityPricePerKwh: 1_700,
      evAnnualMaintenance: 1_200_000,
      evAnnualTax: 350_000,
    });

    expect(result.points).toHaveLength(6);
    expect(result.totalSavingsWithEv).toBeGreaterThan(0);
  });
});
