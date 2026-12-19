"use client";

import React, { useState } from "react";
import { CheckCircle2, Plus, Wrench } from "lucide-react";
import type {
  ExpenseCategory,
  ExpenseLog,
  MaintenanceEvaluation,
  Vehicle,
} from "@/lib/types";
import {
  EXPENSE_CATEGORY_LABELS,
  formatDateId,
  formatNumber,
  formatRupiah,
} from "@/lib/format";
import { expenseLogSchema } from "@/lib/validation";

interface MaintenanceTabProps {
  vehicle: Vehicle;
  evaluations: MaintenanceEvaluation[];
  expenses: ExpenseLog[];
  onMarkDone: (ruleId: string, odometerKm: number) => Promise<void>;
  onAddExpense: (log: Omit<ExpenseLog, "id">) => Promise<void>;
}

export function MaintenanceTab({
  vehicle,
  evaluations,
  expenses,
  onMarkDone,
  onAddExpense,
}: MaintenanceTabProps) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<ExpenseCategory>("service");
  const [title, setTitle] = useState("");
  const [cost, setCost] = useState("");
  const [workshop, setWorkshop] = useState("");
  const [error, setError] = useState<string | null>(null);

  const vehicleExpenses = expenses
    .filter((x) => x.vehicleId === vehicle.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = expenseLogSchema.safeParse({
      vehicleId: vehicle.id,
      date,
      category,
      title,
      cost: Number(cost),
      odometerKm: vehicle.odometerKm,
      workshop: workshop || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Periksa input biaya");
      return;
    }
    await onAddExpense(parsed.data);
    setTitle("");
    setCost("");
    setWorkshop("");
  }

  return (
    <div className="space-y-6">
      {/* Reminder Cards */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <Wrench className="h-4 w-4 text-emerald-400" />
          <h3 className="font-semibold text-white">
            Pengingat Servis Dual-Trigger (KM vs Waktu)
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {evaluations.map((ev) => {
            const badgeClass =
              ev.status === "overdue"
                ? "bg-red-500/15 text-red-300 border-red-500/30"
                : ev.status === "soon"
                ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
            const barClass =
              ev.status === "overdue"
                ? "bg-red-500"
                : ev.status === "soon"
                ? "bg-amber-500"
                : "bg-emerald-500";
            const statusText =
              ev.status === "overdue"
                ? "Telat / Overdue"
                : ev.status === "soon"
                ? "Segera"
                : "Aman";

            return (
              <div
                key={ev.rule.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-semibold text-white">{ev.rule.name}</h4>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badgeClass}`}
                    >
                      {statusText}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Estimasi biaya: {formatRupiah(ev.rule.estimatedCost)}
                  </p>

                  <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${barClass}`}
                      style={{ width: `${ev.progressPercent}%` }}
                    />
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Sisa Jarak</span>
                      <span>
                        {ev.remainingKm <= 0
                          ? `Lewat ${formatNumber(Math.abs(ev.remainingKm), 0)} km`
                          : `${formatNumber(ev.remainingKm, 0)} km lagi`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Jatuh Tempo Waktu</span>
                      <span>{formatDateId(ev.nextDueDate)}</span>
                    </div>
                    {ev.estimatedDueDateByKm && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Prediksi via KM/hari</span>
                        <span className="text-sky-300">
                          ≈ {formatDateId(ev.estimatedDueDateByKm)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => onMarkDone(ev.rule.id, vehicle.odometerKm)}
                  className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-300"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Tandai Selesai ({formatNumber(vehicle.odometerKm, 0)} km)
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Expense Log Form & Table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <form
          onSubmit={handleAddExpense}
          className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-2"
        >
          <h3 className="font-semibold text-white">Catat Biaya Non-Energi</h3>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-slate-400">
              Tanggal
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </label>
            <label className="block text-xs text-slate-400">
              Kategori
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block text-xs text-slate-400">
            Judul Biaya
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Ganti kampas rem depan"
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-slate-400">
              Biaya (Rp)
              <input
                type="number"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder="450000"
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </label>
            <label className="block text-xs text-slate-400">
              Bengkel / Tempat
              <input
                type="text"
                value={workshop}
                onChange={(e) => setWorkshop(e.target.value)}
                placeholder="Opsional"
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </label>
          </div>
          {error && <p className="text-xs text-red-400">{error}</p>}
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            <Plus className="h-4 w-4" />
            Simpan Biaya
          </button>
        </form>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-3">
          <h3 className="mb-4 font-semibold text-white">Riwayat Servis & Biaya</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                  <th className="pb-2.5 pr-4">Tanggal</th>
                  <th className="pb-2.5 pr-4">Item</th>
                  <th className="pb-2.5 pr-4">Kategori</th>
                  <th className="pb-2.5 text-right">Biaya</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {vehicleExpenses.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/30">
                    <td className="py-3 pr-4 whitespace-nowrap text-slate-300">
                      {formatDateId(item.date)}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-white">{item.title}</p>
                      {item.workshop && (
                        <p className="text-xs text-slate-400">{item.workshop}</p>
                      )}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap text-xs text-slate-300">
                      {EXPENSE_CATEGORY_LABELS[item.category]}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap font-medium text-sky-300">
                      {formatRupiah(item.cost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
