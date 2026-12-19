"use client";

import React, { useMemo, useState } from "react";
import { Scale } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { compareIceVsEvTco } from "@/lib/calculations";
import { formatNumber, formatRupiah } from "@/lib/format";

export function TcoComparatorTab() {
  const [annualKm, setAnnualKm] = useState(18000);
  const [years, setYears] = useState(7);
  const [fuelPricePerL, setFuelPricePerL] = useState(12950);
  const [electricityPricePerKwh, setElectricityPricePerKwh] = useState(1700);
  const [icePurchasePrice, setIcePurchasePrice] = useState(280_000_000);
  const [evPurchasePrice, setEvPurchasePrice] = useState(375_000_000);

  const result = useMemo(
    () =>
      compareIceVsEvTco({
        annualKm,
        years,
        icePurchasePrice,
        iceResalePercent: 58,
        iceEfficiencyKmPerL: 12.5,
        fuelPricePerL,
        iceAnnualMaintenance: 4_500_000,
        iceAnnualTax: 3_600_000,
        evPurchasePrice,
        evResalePercent: 54,
        evEfficiencyKmPerKwh: 7.0,
        electricityPricePerKwh,
        evAnnualMaintenance: 1_200_000,
        evAnnualTax: 350_000,
      }),
    [
      annualKm,
      years,
      fuelPricePerL,
      electricityPricePerKwh,
      icePurchasePrice,
      evPurchasePrice,
    ]
  );

  const evWins = result.totalSavingsWithEv > 0;

  return (
    <div className="space-y-6">
      {/* Highlight Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <p className="text-xs uppercase tracking-wider text-slate-400">
            Total Biaya Bersih Bensin ({years} thn)
          </p>
          <p className="mt-2 text-2xl font-bold text-amber-300">
            {formatRupiah(result.finalIceTotal, true)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <p className="text-xs uppercase tracking-wider text-slate-400">
            Total Biaya Bersih EV ({years} thn)
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-300">
            {formatRupiah(result.finalEvTotal, true)}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
          <p className="text-xs uppercase tracking-wider text-emerald-200">
            Titik Impas (Break-Even)
          </p>
          <p className="mt-2 text-2xl font-bold text-white">
            {result.breakEvenYear !== null
              ? `Tahun ke-${result.breakEvenYear}`
              : "Belum impas"}
          </p>
          <p className="mt-1 text-xs text-emerald-200/80">
            {evWins
              ? `EV hemat ${formatRupiah(result.totalSavingsWithEv, true)}`
              : `Bensin lebih hemat ${formatRupiah(
                  Math.abs(result.totalSavingsWithEv),
                  true
                )}`}
          </p>
        </div>
      </div>

      {/* Controls + Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-sky-400" />
            <h3 className="font-semibold text-white">Parameter Simulasi</h3>
          </div>

          <label className="block text-xs text-slate-300">
            <div className="flex justify-between">
              <span>Jarak Tempuh / Tahun</span>
              <span className="font-semibold text-white">
                {formatNumber(annualKm, 0)} km
              </span>
            </div>
            <input
              type="range"
              min={6000}
              max={40000}
              step={1000}
              value={annualKm}
              onChange={(e) => setAnnualKm(Number(e.target.value))}
              className="mt-2 w-full accent-emerald-500"
            />
          </label>

          <label className="block text-xs text-slate-300">
            <div className="flex justify-between">
              <span>Masa Kepemilikan</span>
              <span className="font-semibold text-white">{years} tahun</span>
            </div>
            <input
              type="range"
              min={3}
              max={10}
              step={1}
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
              className="mt-2 w-full accent-emerald-500"
            />
          </label>

          <label className="block text-xs text-slate-300">
            <div className="flex justify-between">
              <span>Harga BBM / Liter</span>
              <span className="font-semibold text-amber-300">
                {formatRupiah(fuelPricePerL)}
              </span>
            </div>
            <input
              type="range"
              min={10000}
              max={20000}
              step={250}
              value={fuelPricePerL}
              onChange={(e) => setFuelPricePerL(Number(e.target.value))}
              className="mt-2 w-full accent-amber-500"
            />
          </label>

          <label className="block text-xs text-slate-300">
            <div className="flex justify-between">
              <span>Tarif Listrik / kWh</span>
              <span className="font-semibold text-emerald-300">
                {formatRupiah(electricityPricePerKwh)}
              </span>
            </div>
            <input
              type="range"
              min={1400}
              max={3500}
              step={100}
              value={electricityPricePerKwh}
              onChange={(e) => setElectricityPricePerKwh(Number(e.target.value))}
              className="mt-2 w-full accent-emerald-500"
            />
          </label>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <label className="block text-xs text-slate-400">
              Harga Beli ICE (jt)
              <input
                type="number"
                value={Math.round(icePurchasePrice / 1_000_000)}
                onChange={(e) =>
                  setIcePurchasePrice(Number(e.target.value) * 1_000_000)
                }
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </label>
            <label className="block text-xs text-slate-400">
              Harga Beli EV (jt)
              <input
                type="number"
                value={Math.round(evPurchasePrice / 1_000_000)}
                onChange={(e) =>
                  setEvPurchasePrice(Number(e.target.value) * 1_000_000)
                }
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </label>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-3">
          <div className="mb-4">
            <h3 className="font-semibold text-white">
              Kurva Kumulatif Biaya Bersih: ICE vs EV
            </h3>
            <p className="text-xs text-slate-400">
              Termasuk depresiasi, biaya energi tahunan, estimasi servis, dan pajak
            </p>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={result.points}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="year"
                  stroke="#64748b"
                  fontSize={12}
                  tickFormatter={(v) => `Thn ${v}`}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={12}
                  tickFormatter={(v) => formatRupiah(v, true).replace("Rp ", "")}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "12px",
                    color: "#f8fafc",
                  }}
                  labelFormatter={(v) => `Tahun ke-${v}`}
                  formatter={(val: number, name: string) => [
                    formatRupiah(val),
                    name === "iceCumulative" ? "Bensin (ICE)" : "Listrik (EV)",
                  ]}
                />
                <Legend
                  formatter={(value) =>
                    value === "iceCumulative" ? "Bensin (ICE)" : "Listrik (EV)"
                  }
                />
                <Line
                  type="monotone"
                  dataKey="iceCumulative"
                  stroke="#f59e0b"
                  strokeWidth={3}
                  dot={{ r: 3.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="evCumulative"
                  stroke="#10b981"
                  strokeWidth={3}
                  dot={{ r: 3.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
