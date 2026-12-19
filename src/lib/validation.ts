import { z } from "zod";

export const energyLogSchema = z.object({
  vehicleId: z.string().min(1, "Pilih kendaraan"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal YYYY-MM-DD"),
  odometerKm: z.number().finite().positive("Odometer harus lebih dari 0"),
  volume: z.number().finite().positive("Volume harus lebih dari 0"),
  totalCost: z.number().finite().positive("Total biaya harus lebih dari 0"),
  isFullTank: z.boolean(),
  energyLabel: z.string().min(1, "Jenis energi wajib diisi").max(40),
  station: z.string().max(60).optional(),
  notes: z.string().max(200).optional(),
});

export const expenseLogSchema = z.object({
  vehicleId: z.string().min(1, "Pilih kendaraan"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal YYYY-MM-DD"),
  category: z.enum([
    "service",
    "tax",
    "insurance",
    "toll",
    "parking",
    "mod",
    "other",
  ]),
  title: z.string().min(2, "Judul biaya wajib diisi").max(80),
  cost: z.number().finite().positive("Biaya harus lebih dari 0"),
  odometerKm: z.number().finite().nonnegative().optional(),
  workshop: z.string().max(60).optional(),
  notes: z.string().max(200).optional(),
});

export const vehicleSchema = z.object({
  name: z.string().min(2, "Nama kendaraan wajib diisi").max(50),
  brand: z.string().min(1).max(30),
  model: z.string().min(1).max(40),
  year: z.number().int().min(1980).max(2030),
  plateNumber: z.string().min(2).max(16),
  category: z.enum(["car", "motorcycle"]),
  powertrain: z.enum(["ICE", "HYBRID", "EV"]),
  odometerKm: z.number().finite().nonnegative(),
  purchasePrice: z.number().finite().positive(),
  estimatedResaleValue: z.number().finite().nonnegative(),
  annualTax: z.number().finite().nonnegative(),
  annualInsurance: z.number().finite().nonnegative(),
  tankOrBatteryCapacity: z.number().finite().positive(),
});

export const maintenanceRuleSchema = z.object({
  vehicleId: z.string().min(1),
  name: z.string().min(2).max(60),
  intervalKm: z.number().finite().positive(),
  intervalDays: z.number().int().positive(),
  lastDoneKm: z.number().finite().nonnegative(),
  lastDoneDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  estimatedCost: z.number().finite().nonnegative(),
});
