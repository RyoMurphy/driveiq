"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  Fuel,
  Gauge,
  Wallet,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  MaintenanceEvaluation,
  Vehicle,
  VehicleMetrics,
} from "@/lib/types";
import { formatDateId, formatNumber, formatRupiah } from "@/lib/format";

interface OverviewTabProps {
  vehicle: Vehicle;
  metrics: VehicleMetrics;
  maintenance: MaintenanceEvaluation[];
  onGoToAi: () => void;
  onGoToMaintenance: () => void;
}

export function OverviewTab({
  vehicle,
  metrics,
  maintenance,
  onGoToAi,
  onGoToMaintenance,
}: OverviewTabProps) {
  const isEv = vehicle.powertrain === "EV";
  const overdueCount = maintenance.filter((m) => m.status === "overdue").length;
  const soonCount = maintenance.filter((m) => m.status === "soon").length;

  const costBreakdown = [
    { name: "Depresiasi", value: metrics.depreciation, color: "#64748b" },
    {
      name: isEv ? "Listrik" : "BBM",
      value: metrics.totalEnergyCost,
      color: "#10b981",
    },
    { name: "Servis & Lain", value: metrics.totalExpenseCost, color: "#38bdf8" },
  ];

  const chartData = metrics.efficiencyHistory.map((p) => ({
    label: formatDateId(p.date).replace(/\s2026/, ""),
    efficiency: p.efficiency,
    costPerKm: p.costPerKm,
    odometer: p.odometerKm,
  }));

  return (
    <div className="space-y-6">
      {/* Anomaly Alert Banner */}
      {metrics.hasEfficiencyAnomaly && metrics.efficiencyDropPercent !== null && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-amber-500/20 p-2 text-amber-300">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold text-amber-200">
                Deteksi Anomali Efisiensi ({metrics.efficiencyDropPercent}% turun)
              </p>
              <p className="text-sm text-amber-100/80">
                Konsumsi {vehicle.name} turun dari rata-rata{" "}
                <span className="font-medium text-white">
                  {metrics.avgEfficiency} {metrics.efficiencyUnit}
                </span>{" "}
                menjadi{" "}
                <span className="font-medium text-white">
                  {metrics.recentEfficiency} {metrics.efficiencyUnit}
                </span>
                . Periksa tekanan ban, filter udara, atau gaya berkendara.
              </p>
            </div>
          </div>
          <button
            onClick={onGoToAi}
            className="shrink-0 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
          >
            Tanya AI Diagnosis
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">
              Efisiensi Rata-rata
            </span>
            {isEv ? (
              <Zap className="h-4 w-4 text-emerald-400" />
            ) : (
              <Fuel className="h-4 w-4 text-sky-400" />
            )}
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">
              {metrics.avgEfficiency ?? "—"}
            </span>
            <span className="text-sm text-slate-400">
              {metrics.efficiencyUnit}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs">
            {metrics.efficiencyDropPercent !== null &&
            metrics.efficiencyDropPercent > 0 ? (
              <>
                <ArrowDownRight className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-amber-300">
                  Terakhir: {metrics.recentEfficiency} {metrics.efficiencyUnit}
                </span>
              </>
            ) : (
              <>
                <ArrowUpRight className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-300">
                  Metode full-to-full akurat
                </span>
              </>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">
              Biaya Operasional / km
            </span>
            <Gauge className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold text-white">
              {metrics.costPerKm ? formatRupiah(metrics.costPerKm) : "—"}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Rata-rata {formatRupiah(metrics.monthlyAvgCost, true)} / bulan ·{" "}
            {formatNumber(metrics.avgDailyKm)} km/hari
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">
              Total TCO Tercatat
            </span>
            <Wallet className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-3">
            <span className="text-3xl font-bold text-white">
              {formatRupiah(metrics.tcoTotal, true)}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Depresiasi + {isEv ? "Listrik" : "BBM"} + Servis & pajak
          </p>
        </div>

        <button
          onClick={onGoToMaintenance}
          className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-left transition hover:border-emerald-500/40 hover:bg-slate-900"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">
              Status Servis
            </span>
            <CalendarClock
              className={`h-4 w-4 ${
                overdueCount > 0
                  ? "text-red-400"
                  : soonCount > 0
                  ? "text-amber-400"
                  : "text-emerald-400"
              }`}
            />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">
              {overdueCount > 0
                ? `${overdueCount} Telat`
                : soonCount > 0
                ? `${soonCount} Segera`
                : "Aman"}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            {maintenance.length} jadwal dipantau · Odo{" "}
            {formatNumber(vehicle.odometerKm, 0)} km
          </p>
        </button>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-white">
                Tren Efisiensi ({metrics.efficiencyUnit})
              </h3>
              <p className="text-xs text-slate-400">
                Dihitung otomatis dengan metode full-to-full dari odometer
              </p>
            </div>
            <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300">
              {formatNumber(metrics.totalDistanceTrackedKm, 0)} km terlacak
            </span>
          </div>
          <div className="h-64 w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="effGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="label"
                    stroke="#64748b"
                    fontSize={12}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={12}
                    tickLine={false}
                    domain={["auto", "auto"]}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "12px",
                      color: "#f8fafc",
                    }}
                    formatter={(val: number) => [
                      `${val} ${metrics.efficiencyUnit}`,
                      "Efisiensi",
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="efficiency"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fill="url(#effGrad)"
                    dot={{ r: 4, fill: "#10b981", strokeWidth: 0 }}
                    activeDot={{ r: 6, fill: "#38bdf8" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                Tambahkan minimal 2 log Full Tank untuk melihat grafik efisiensi.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="mb-4">
            <h3 className="font-semibold text-white">Komposisi TCO</h3>
            <p className="text-xs text-slate-400">
              Estimasi total biaya kepemilikan saat ini
            </p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costBreakdown} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#1e293b"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  stroke="#64748b"
                  fontSize={11}
                  tickFormatter={(v) => formatRupiah(v, true).replace("Rp ", "")}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#cbd5e1"
                  fontSize={12}
                  width={84}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "12px",
                    color: "#f8fafc",
                  }}
                  formatter={(val: number) => [formatRupiah(val), "Biaya"]}
                />
                <Bar dataKey="value" radius={[0, 8, 8, 0]}>
                  {costBreakdown.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 space-y-1.5 border-t border-slate-800 pt-3 text-xs">
            {costBreakdown.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-400">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-medium text-slate-200">
                  {formatRupiah(item.value, true)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
