import type { ExpenseCategory } from "./types";

export function formatRupiah(amount: number, compact = false): string {
  if (compact) {
    const abs = Math.abs(amount);
    const sign = amount < 0 ? "-" : "";
    if (abs >= 1_000_000_000) {
      return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1)} M`;
    }
    if (abs >= 1_000_000) {
      return `${sign}Rp ${(abs / 1_000_000).toFixed(1)} jt`;
    }
    if (abs >= 1_000) {
      return `${sign}Rp ${Math.round(abs / 1_000)} rb`;
    }
  }
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(value: number, maxDigits = 1): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: maxDigits,
  }).format(value);
}

export function formatDateId(dateIso: string): string {
  const date = new Date(`${dateIso}T00:00:00`);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  service: "Servis & Sparepart",
  tax: "Pajak STNK",
  insurance: "Asuransi",
  toll: "Tol",
  parking: "Parkir",
  mod: "Modifikasi",
  other: "Lainnya",
};
