"use client";

import React, { useMemo, useState } from "react";
import {
  Bot,
  Car,
  Cloud,
  Fuel,
  Gauge,
  LayoutDashboard,
  LogOut,
  RotateCcw,
  Scale,
  Wrench,
  Zap,
} from "lucide-react";
import { useGarage } from "./garage-provider";
import {
  calculateVehicleMetrics,
  evaluateMaintenanceRule,
} from "@/lib/calculations";
import { OverviewTab } from "./overview-tab";
import { LogsTab } from "./logs-tab";
import { MaintenanceTab } from "./maintenance-tab";
import { TcoComparatorTab } from "./tco-comparator-tab";
import { AiInsightPanel } from "./ai-insight-panel";
import { formatNumber } from "@/lib/format";

type TabId = "overview" | "logs" | "maintenance" | "tco" | "ai";

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "logs", label: "Log Energi", icon: Fuel },
  { id: "maintenance", label: "Servis & Biaya", icon: Wrench },
  { id: "tco", label: "ICE vs EV", icon: Scale },
  { id: "ai", label: "AI Analyst", icon: Bot },
];

export function DriveIQApp() {
  const {
    vehicles,
    energyLogs,
    expenseLogs,
    maintenanceRules,
    selectedVehicle,
    setSelectedVehicleId,
    addEnergyLog,
    addExpenseLog,
    markRuleDone,
    resetDemoData,
    mode,
    firebaseAvailable,
    user,
    signInWithGoogle,
    logout,
  } = useGarage();

  const [activeTab, setActiveTab] = useState<TabId>("overview");

  const metrics = useMemo(() => {
    if (!selectedVehicle) return null;
    return calculateVehicleMetrics(selectedVehicle, energyLogs, expenseLogs);
  }, [selectedVehicle, energyLogs, expenseLogs]);

  const maintenance = useMemo(() => {
    if (!selectedVehicle || !metrics) return [];
    return maintenanceRules
      .filter((r) => r.vehicleId === selectedVehicle.id)
      .map((r) =>
        evaluateMaintenanceRule(
          r,
          selectedVehicle.odometerKm,
          metrics.avgDailyKm
        )
      )
      .sort((a, b) => {
        const order = { overdue: 0, soon: 1, safe: 2 };
        return order[a.status] - order[b.status];
      });
  }, [selectedVehicle, maintenanceRules, metrics]);

  if (!selectedVehicle || !metrics) {
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-400">
        Memuat garasi DriveIQ...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090d16]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#090d16]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-sky-500 text-slate-950 shadow-lg shadow-emerald-500/20">
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">
                Drive<span className="text-emerald-400">IQ</span>
              </span>
              <span className="ml-2 hidden rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-300 sm:inline">
                {mode === "firebase" ? "Firebase Sync" : "Demo Mode"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {mode === "demo" && (
              <button
                onClick={resetDemoData}
                title="Reset data demo"
                className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset Demo</span>
              </button>
            )}

            {firebaseAvailable && !user && (
              <button
                onClick={signInWithGoogle}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                <Cloud className="h-3.5 w-3.5" />
                Login Google
              </button>
            )}

            {user && (
              <button
                onClick={logout}
                className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-red-500/40 hover:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Garage Vehicle Switcher */}
        <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Garasi Pintar & Analitik TCO
            </h1>
            <p className="text-sm text-slate-400">
              Pilih kendaraan untuk melihat efisiensi, jadwal servis, dan
              rekomendasi AI.
            </p>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {vehicles.map((v) => {
            const active = v.id === selectedVehicle.id;
            const isEv = v.powertrain === "EV";
            return (
              <button
                key={v.id}
                onClick={() => setSelectedVehicleId(v.id)}
                className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
                  active
                    ? "border-emerald-500/60 bg-emerald-500/10 shadow-lg shadow-emerald-950/30"
                    : "border-slate-800 bg-slate-900/60 hover:border-slate-700 hover:bg-slate-900"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      isEv
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-sky-500/20 text-sky-300"
                    }`}
                  >
                    {isEv ? (
                      <Zap className="h-5 w-5" />
                    ) : (
                      <Car className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-white">{v.name}</p>
                    <p className="text-xs text-slate-400">
                      {v.brand} {v.year} · {v.plateNumber}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      isEv
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {v.powertrain}
                  </span>
                  <p className="mt-1 text-xs font-medium text-slate-300">
                    {formatNumber(v.odometerKm, 0)} km
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Navigation Tabs */}
        <nav className="flex gap-2 overflow-x-auto border-b border-slate-800 pb-3">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-slate-800 text-white shadow-sm"
                    : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${active ? "text-emerald-400" : ""}`}
                />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Active View */}
        {activeTab === "overview" && (
          <OverviewTab
            vehicle={selectedVehicle}
            metrics={metrics}
            maintenance={maintenance}
            onGoToAi={() => setActiveTab("ai")}
            onGoToMaintenance={() => setActiveTab("maintenance")}
          />
        )}
        {activeTab === "logs" && (
          <LogsTab
            vehicle={selectedVehicle}
            logs={energyLogs}
            onAddLog={addEnergyLog}
          />
        )}
        {activeTab === "maintenance" && (
          <MaintenanceTab
            vehicle={selectedVehicle}
            evaluations={maintenance}
            expenses={expenseLogs}
            onMarkDone={markRuleDone}
            onAddExpense={addExpenseLog}
          />
        )}
        {activeTab === "tco" && <TcoComparatorTab />}
        {activeTab === "ai" && (
          <AiInsightPanel
            vehicle={selectedVehicle}
            metrics={metrics}
            maintenance={maintenance}
          />
        )}
      </main>

      <footer className="mt-10 border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
        DriveIQ — Built with Next.js, TypeScript, Firebase & Google Gemini AI
      </footer>
    </div>
  );
}
