"use client";

import React, { useState } from "react";
import { Bot, Loader2, Sparkles } from "lucide-react";
import type {
  MaintenanceEvaluation,
  Vehicle,
  VehicleMetrics,
} from "@/lib/types";

interface AiInsightPanelProps {
  vehicle: Vehicle;
  metrics: VehicleMetrics;
  maintenance: MaintenanceEvaluation[];
}

export function AiInsightPanel({
  vehicle,
  metrics,
  maintenance,
}: AiInsightPanelProps) {
  const [loading, setLoading] = useState(false);
  const [insight, setInsight] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAnalyze() {
    setLoading(true);
    setError(null);
    setNote(null);
    try {
      const res = await fetch("/api/ai/insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicleName: vehicle.name,
          powertrain: vehicle.powertrain,
          avgEfficiency: metrics.avgEfficiency,
          recentEfficiency: metrics.recentEfficiency,
          efficiencyUnit: metrics.efficiencyUnit,
          efficiencyDropPercent: metrics.efficiencyDropPercent,
          costPerKm: metrics.costPerKm,
          monthlyAvgCost: metrics.monthlyAvgCost,
          upcomingMaintenance: maintenance.map((m) => ({
            name: m.rule.name,
            status: m.status,
            remainingKm: m.remainingKm,
            remainingDays: m.remainingDays,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat analisis");
      setInsight(json.insight);
      setSource(json.source);
      setNote(json.note ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-slate-900 to-sky-500/10 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl bg-emerald-500/20 p-3 text-emerald-300">
              <Bot className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                DriveIQ AI Maintenance Analyst
              </h3>
              <p className="text-sm text-slate-300">
                Analisis kesehatan efisiensi, prioritas servis, dan saran hemat
                biaya khusus untuk{" "}
                <span className="font-semibold text-white">{vehicle.name}</span>.
              </p>
            </div>
          </div>
          <button
            onClick={handleAnalyze}
            disabled={loading}
            className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {loading ? "Menganalisis..." : "Generate AI Insight"}
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {insight && (
          <div className="mt-5 rounded-xl border border-slate-700/80 bg-slate-950/70 p-5">
            <div className="mb-2 flex items-center gap-2">
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                {source === "gemini" ? "Powered by Gemini AI" : "Rule Engine Lokal"}
              </span>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">
              {insight}
            </p>
            {note && <p className="mt-3 text-xs text-slate-400">{note}</p>}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <p className="text-xs font-semibold uppercase text-sky-400">
            1. Graceful Fallback
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Kalau kuota Gemini API free tier habis atau key belum diisi, fitur
            utama & analisis lokal tetap berjalan 100% tanpa error.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <p className="text-xs font-semibold uppercase text-emerald-400">
            2. Server-Side Security
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            `GEMINI_API_KEY` hanya dibaca di API Route server Next.js, tidak
            pernah terekspos ke bundle browser user.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <p className="text-xs font-semibold uppercase text-amber-400">
            3. Context-Aware
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Prompt AI menerima ringkasan data terstruktur kendaraanmu (efisiensi,
            biaya/km, dan status servis dual-trigger).
          </p>
        </div>
      </div>
    </div>
  );
}
