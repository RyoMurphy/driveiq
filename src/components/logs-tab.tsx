"use client";

import React, { useState } from "react";
import { Plus, Sparkles } from "lucide-react";
import type { EnergyLog, Vehicle } from "@/lib/types";
import { energyLogSchema } from "@/lib/validation";
import { formatDateId, formatNumber, formatRupiah } from "@/lib/format";

interface LogsTabProps {
  vehicle: Vehicle;
  logs: EnergyLog[];
  onAddLog: (log: Omit<EnergyLog, "id">) => Promise<void>;
}

export function LogsTab({ vehicle, logs, onAddLog }: LogsTabProps) {
  const isEv = vehicle.powertrain === "EV";
  const unitLabel = isEv ? "kWh" : "L";

  const [quickText, setQuickText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseNote, setParseNote] = useState<string | null>(null);

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [odometerKm, setOdometerKm] = useState(String(vehicle.odometerKm + 250));
  const [volume, setVolume] = useState("");
  const [totalCost, setTotalCost] = useState("");
  const [energyLabel, setEnergyLabel] = useState(
    isEv ? "Home Charging PLN" : "Pertamax"
  );
  const [station, setStation] = useState("");
  const [isFullTank, setIsFullTank] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const sortedLogs = [...logs]
    .filter((l) => l.vehicleId === vehicle.id)
    .sort((a, b) => b.odometerKm - a.odometerKm);

  async function handleQuickParse() {
    if (!quickText.trim()) return;
    setParsing(true);
    setParseNote(null);
    setError(null);
    try {
      const res = await fetch("/api/ai/parse-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: quickText,
          powertrain: vehicle.powertrain,
          currentOdometerKm: vehicle.odometerKm,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memproses teks");

      const data = json.data;
      if (data.volume) setVolume(String(data.volume));
      if (data.totalCost) setTotalCost(String(data.totalCost));
      if (data.odometerKm) setOdometerKm(String(data.odometerKm));
      if (typeof data.isFullTank === "boolean") setIsFullTank(data.isFullTank);
      if (data.energyLabel) setEnergyLabel(data.energyLabel);

      setParseNote(
        `Terisi otomatis via ${
          json.source === "gemini" ? "Gemini AI" : "Parser Lokal"
        }. Cek angka sebelum simpan.`
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memproses teks AI");
    } finally {
      setParsing(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = energyLogSchema.safeParse({
      vehicleId: vehicle.id,
      date,
      odometerKm: Number(odometerKm),
      volume: Number(volume),
      totalCost: Number(totalCost),
      isFullTank,
      energyLabel,
      station: station || undefined,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Periksa kembali input");
      return;
    }

    const vol = parsed.data.volume;
    const cost = parsed.data.totalCost;
    setSaving(true);
    try {
      await onAddLog({
        ...parsed.data,
        unitPrice: Math.round(cost / vol),
      });
      setVolume("");
      setTotalCost("");
      setStation("");
      setQuickText("");
      setParseNote(null);
      setOdometerKm(String(Math.max(vehicle.odometerKm, parsed.data.odometerKm) + 250));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
      {/* Form */}
      <div className="space-y-4 lg:col-span-2">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-300">
            <Sparkles className="h-4 w-4" />
            Quick Log AI (Bahasa Santai)
          </div>
          <p className="mb-3 text-xs text-slate-400">
            Contoh:{" "}
            <span className="text-slate-300">
              {isEv
                ? '"cas spklu 50 kwh 123rb full odo 19300"'
                : '"isi pertamax 300rb full tank odo 45050"'}
            </span>
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={quickText}
              onChange={(e) => setQuickText(e.target.value)}
              placeholder="Ketik catatan pengisian..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleQuickParse}
              disabled={parsing}
              className="shrink-0 rounded-xl bg-emerald-500 px-3.5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
            >
              {parsing ? "..." : "Isi"}
            </button>
          </div>
          {parseNote && (
            <p className="mt-2 text-xs text-emerald-300">{parseNote}</p>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
        >
          <h3 className="font-semibold text-white">
            Catat Pengisian {isEv ? "Listrik (EV)" : "BBM"}
          </h3>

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
              Odometer (km)
              <input
                type="number"
                value={odometerKm}
                onChange={(e) => setOdometerKm(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-slate-400">
              Volume ({unitLabel})
              <input
                type="number"
                step="0.01"
                value={volume}
                onChange={(e) => setVolume(e.target.value)}
                placeholder={isEv ? "52.5" : "35.0"}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </label>
            <label className="block text-xs text-slate-400">
              Total Biaya (Rp)
              <input
                type="number"
                value={totalCost}
                onChange={(e) => setTotalCost(e.target.value)}
                placeholder={isEv ? "90000" : "450000"}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-slate-400">
              Jenis {isEv ? "Charging" : "BBM"}
              <input
                type="text"
                value={energyLabel}
                onChange={(e) => setEnergyLabel(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </label>
            <label className="block text-xs text-slate-400">
              Lokasi / SPBU
              <input
                type="text"
                value={station}
                onChange={(e) => setStation(e.target.value)}
                placeholder="Opsional"
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </label>
          </div>

          <label className="flex items-center gap-2 pt-1 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={isFullTank}
              onChange={(e) => setIsFullTank(e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-500"
            />
            {isEv ? "Cas penuh (100%)" : "Isi Full Tank (direkomendasikan)"}
          </label>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {saving ? "Menyimpan..." : "Simpan Log Energi"}
          </button>
        </form>
      </div>

      {/* History */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-3">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-white">Riwayat Pengisian</h3>
            <p className="text-xs text-slate-400">
              {sortedLogs.length} catatan untuk {vehicle.name}
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <th className="pb-2.5 pr-4">Tanggal</th>
                <th className="pb-2.5 pr-4">Odometer</th>
                <th className="pb-2.5 pr-4">Energi</th>
                <th className="pb-2.5 pr-4">Volume</th>
                <th className="pb-2.5 text-right">Biaya</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {sortedLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/30">
                  <td className="py-3 pr-4 whitespace-nowrap text-slate-300">
                    {formatDateId(log.date)}
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap font-medium text-white">
                    {formatNumber(log.odometerKm, 0)} km
                  </td>
                  <td className="py-3 pr-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-slate-200">{log.energyLabel}</span>
                      {log.isFullTank ? (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                          Full
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                          Parsial
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap text-slate-300">
                    {formatNumber(log.volume, 2)} {unitLabel}
                  </td>
                  <td className="py-3 text-right whitespace-nowrap font-medium text-emerald-300">
                    {formatRupiah(log.totalCost)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
