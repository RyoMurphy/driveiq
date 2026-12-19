export type PowertrainType = "ICE" | "HYBRID" | "EV";

export type VehicleCategory = "car" | "motorcycle";

export interface Vehicle {
  id: string;
  name: string;
  brand: string;
  model: string;
  year: number;
  plateNumber: string;
  category: VehicleCategory;
  powertrain: PowertrainType;
  odometerKm: number;
  purchasePrice: number;
  estimatedResaleValue: number;
  annualTax: number;
  annualInsurance: number;
  tankOrBatteryCapacity: number; // Liter for ICE/Hybrid, kWh for EV
  accentColor: string;
}

export interface EnergyLog {
  id: string;
  vehicleId: string;
  date: string; // YYYY-MM-DD
  odometerKm: number;
  volume: number; // Liter (ICE/HYBRID) or kWh (EV)
  unitPrice: number;
  totalCost: number;
  isFullTank: boolean;
  energyLabel: string; // e.g., "Pertamax", "Pertalite", "SPKLU PLN"
  station?: string;
  notes?: string;
}

export type ExpenseCategory =
  | "service"
  | "tax"
  | "insurance"
  | "toll"
  | "parking"
  | "mod"
  | "other";

export interface ExpenseLog {
  id: string;
  vehicleId: string;
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
  title: string;
  cost: number;
  odometerKm?: number;
  workshop?: string;
  notes?: string;
}

export type ReminderStatus = "safe" | "soon" | "overdue";

export interface MaintenanceRule {
  id: string;
  vehicleId: string;
  name: string;
  intervalKm: number;
  intervalDays: number;
  lastDoneKm: number;
  lastDoneDate: string; // YYYY-MM-DD
  estimatedCost: number;
}

export interface MaintenanceEvaluation {
  rule: MaintenanceRule;
  nextDueKm: number;
  remainingKm: number;
  nextDueDate: string;
  remainingDays: number;
  estimatedDueDateByKm: string | null;
  status: ReminderStatus;
  progressPercent: number;
}

export interface EfficiencyPoint {
  logId: string;
  date: string;
  odometerKm: number;
  distanceKm: number;
  volumeUsed: number;
  efficiency: number; // km/L or km/kWh
  costPerKm: number;
}

export interface VehicleMetrics {
  totalEnergyCost: number;
  totalExpenseCost: number;
  totalVolume: number;
  totalDistanceTrackedKm: number;
  avgEfficiency: number | null; // km/L or km/kWh
  recentEfficiency: number | null;
  efficiencyDropPercent: number | null;
  hasEfficiencyAnomaly: boolean;
  costPerKm: number | null;
  monthlyAvgCost: number;
  depreciation: number;
  tcoTotal: number;
  avgDailyKm: number;
  efficiencyUnit: "km/L" | "km/kWh";
  volumeUnit: "L" | "kWh";
  efficiencyHistory: EfficiencyPoint[];
}

export interface TcoComparisonInput {
  annualKm: number;
  years: number;
  icePurchasePrice: number;
  iceResalePercent: number; // 0-100
  iceEfficiencyKmPerL: number;
  fuelPricePerL: number;
  iceAnnualMaintenance: number;
  iceAnnualTax: number;
  evPurchasePrice: number;
  evResalePercent: number; // 0-100
  evEfficiencyKmPerKwh: number;
  electricityPricePerKwh: number;
  evAnnualMaintenance: number;
  evAnnualTax: number;
}

export interface TcoYearPoint {
  year: number;
  iceCumulative: number;
  evCumulative: number;
  difference: number; // ice - ev (positive means EV cheaper)
}

export interface TcoComparisonResult {
  points: TcoYearPoint[];
  breakEvenYear: number | null;
  finalIceTotal: number;
  finalEvTotal: number;
  totalSavingsWithEv: number;
}
