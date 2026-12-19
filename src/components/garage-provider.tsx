"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import {
  DEMO_ENERGY_LOGS,
  DEMO_EXPENSE_LOGS,
  DEMO_MAINTENANCE_RULES,
  DEMO_VEHICLES,
} from "@/lib/demo-data";
import {
  getFirebaseClient,
  isFirebaseConfigured,
} from "@/lib/firebase/config";
import {
  fetchUserGarage,
  saveEnergyLog,
  saveExpenseLog,
  saveMaintenanceRule,
  saveVehicle,
} from "@/lib/firebase/repository";
import type {
  EnergyLog,
  ExpenseLog,
  MaintenanceRule,
  Vehicle,
} from "@/lib/types";

const STORAGE_KEY = "driveiq-demo-state-v1";

interface PersistedState {
  vehicles: Vehicle[];
  energyLogs: EnergyLog[];
  expenseLogs: ExpenseLog[];
  maintenanceRules: MaintenanceRule[];
  selectedVehicleId: string;
}

interface GarageContextValue {
  vehicles: Vehicle[];
  energyLogs: EnergyLog[];
  expenseLogs: ExpenseLog[];
  maintenanceRules: MaintenanceRule[];
  selectedVehicleId: string;
  selectedVehicle: Vehicle | null;
  setSelectedVehicleId: (id: string) => void;
  addEnergyLog: (log: Omit<EnergyLog, "id">) => Promise<void>;
  addExpenseLog: (log: Omit<ExpenseLog, "id">) => Promise<void>;
  addVehicle: (vehicle: Omit<Vehicle, "id">) => Promise<void>;
  markRuleDone: (ruleId: string, odometerKm: number) => Promise<void>;
  resetDemoData: () => void;
  mode: "demo" | "firebase";
  firebaseAvailable: boolean;
  user: User | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  loading: boolean;
}

const GarageContext = createContext<GarageContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function GarageProvider({ children }: { children: React.ReactNode }) {
  const firebaseAvailable = isFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const [vehicles, setVehicles] = useState<Vehicle[]>(DEMO_VEHICLES);
  const [energyLogs, setEnergyLogs] = useState<EnergyLog[]>(DEMO_ENERGY_LOGS);
  const [expenseLogs, setExpenseLogs] = useState<ExpenseLog[]>(DEMO_EXPENSE_LOGS);
  const [maintenanceRules, setMaintenanceRules] = useState<MaintenanceRule[]>(
    DEMO_MAINTENANCE_RULES
  );
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    DEMO_VEHICLES[0].id
  );

  // Load local demo state saat belum login Firebase
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedState;
        if (parsed.vehicles?.length) {
          setVehicles(parsed.vehicles);
          setEnergyLogs(parsed.energyLogs ?? []);
          setExpenseLogs(parsed.expenseLogs ?? []);
          setMaintenanceRules(parsed.maintenanceRules ?? []);
          setSelectedVehicleId(parsed.selectedVehicleId || parsed.vehicles[0].id);
        }
      }
    } catch {
      // Abaikan JSON corrupt dan fallback ke demo data
    } finally {
      if (!firebaseAvailable) {
        setLoading(false);
      }
    }
  }, [firebaseAvailable]);

  // Listen auth Firebase kalau env sudah dikonfigurasi
  useEffect(() => {
    if (!firebaseAvailable) return;
    const client = getFirebaseClient();
    if (!client) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(client.auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        setLoading(true);
        try {
          const data = await fetchUserGarage(nextUser.uid);
          if (data.vehicles.length > 0) {
            setVehicles(data.vehicles);
            setEnergyLogs(data.energyLogs);
            setExpenseLogs(data.expenseLogs);
            setMaintenanceRules(data.maintenanceRules);
            setSelectedVehicleId(data.vehicles[0].id);
          }
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    });

    return () => unsub();
  }, [firebaseAvailable]);

  // Simpan perubahan Demo Mode ke localStorage
  useEffect(() => {
    if (user || loading) return;
    const payload: PersistedState = {
      vehicles,
      energyLogs,
      expenseLogs,
      maintenanceRules,
      selectedVehicleId,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Abaikan bila quota storage penuh
    }
  }, [vehicles, energyLogs, expenseLogs, maintenanceRules, selectedVehicleId, user, loading]);

  const mode: "demo" | "firebase" = user ? "firebase" : "demo";

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) ?? vehicles[0] ?? null,
    [vehicles, selectedVehicleId]
  );

  async function addEnergyLog(input: Omit<EnergyLog, "id">) {
    const log: EnergyLog = { ...input, id: makeId("e") };
    setEnergyLogs((prev) => [log, ...prev]);

    // Update odometer kendaraan otomatis bila log lebih tinggi
    setVehicles((prev) =>
      prev.map((v) =>
        v.id === log.vehicleId && log.odometerKm > v.odometerKm
          ? { ...v, odometerKm: log.odometerKm }
          : v
      )
    );

    if (user) {
      await saveEnergyLog(user.uid, log);
    }
  }

  async function addExpenseLog(input: Omit<ExpenseLog, "id">) {
    const log: ExpenseLog = { ...input, id: makeId("x") };
    setExpenseLogs((prev) => [log, ...prev]);
    if (user) {
      await saveExpenseLog(user.uid, log);
    }
  }

  async function addVehicle(input: Omit<Vehicle, "id">) {
    const vehicle: Vehicle = { ...input, id: makeId("v") };
    setVehicles((prev) => [...prev, vehicle]);
    setSelectedVehicleId(vehicle.id);
    if (user) {
      await saveVehicle(user.uid, vehicle);
    }
  }

  async function markRuleDone(ruleId: string, odometerKm: number) {
    const today = new Date().toISOString().slice(0, 10);
    let updated: MaintenanceRule | null = null;

    setMaintenanceRules((prev) =>
      prev.map((r) => {
        if (r.id !== ruleId) return r;
        updated = { ...r, lastDoneKm: odometerKm, lastDoneDate: today };
        return updated;
      })
    );

    if (user && updated) {
      await saveMaintenanceRule(user.uid, updated);
    }
  }

  function resetDemoData() {
    setVehicles(DEMO_VEHICLES);
    setEnergyLogs(DEMO_ENERGY_LOGS);
    setExpenseLogs(DEMO_EXPENSE_LOGS);
    setMaintenanceRules(DEMO_MAINTENANCE_RULES);
    setSelectedVehicleId(DEMO_VEHICLES[0].id);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  async function signInWithGoogle() {
    const client = getFirebaseClient();
    if (!client) return;
    await signInWithPopup(client.auth, client.googleProvider);
  }

  async function logout() {
    const client = getFirebaseClient();
    if (!client) return;
    await signOut(client.auth);
  }

  return (
    <GarageContext.Provider
      value={{
        vehicles,
        energyLogs,
        expenseLogs,
        maintenanceRules,
        selectedVehicleId,
        selectedVehicle,
        setSelectedVehicleId,
        addEnergyLog,
        addExpenseLog,
        addVehicle,
        markRuleDone,
        resetDemoData,
        mode,
        firebaseAvailable,
        user,
        signInWithGoogle,
        logout,
        loading,
      }}
    >
      {children}
    </GarageContext.Provider>
  );
}

export function useGarage(): GarageContextValue {
  const ctx = useContext(GarageContext);
  if (!ctx) {
    throw new Error("useGarage must be used inside GarageProvider");
  }
  return ctx;
}
