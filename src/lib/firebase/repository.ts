import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";
import { getFirebaseClient } from "./config";
import type {
  EnergyLog,
  ExpenseLog,
  MaintenanceRule,
  Vehicle,
} from "@/lib/types";

/**
 * Helper untuk mengambil koleksi kendaraan di bawah user tertentu:
 * users/{uid}/vehicles/{vehicleId}/...
 */
export async function fetchUserGarage(uid: string): Promise<{
  vehicles: Vehicle[];
  energyLogs: EnergyLog[];
  expenseLogs: ExpenseLog[];
  maintenanceRules: MaintenanceRule[];
}> {
  const client = getFirebaseClient();
  if (!client) {
    return {
      vehicles: [],
      energyLogs: [],
      expenseLogs: [],
      maintenanceRules: [],
    };
  }

  const vehiclesSnap = await getDocs(
    collection(client.db, "users", uid, "vehicles")
  );
  const vehicles = vehiclesSnap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
  })) as Vehicle[];

  const energyLogs: EnergyLog[] = [];
  const expenseLogs: ExpenseLog[] = [];
  const maintenanceRules: MaintenanceRule[] = [];

  for (const v of vehicles) {
    const [eSnap, xSnap, mSnap] = await Promise.all([
      getDocs(
        query(
          collection(client.db, "users", uid, "vehicles", v.id, "energyLogs"),
          orderBy("date", "desc")
        )
      ),
      getDocs(
        query(
          collection(client.db, "users", uid, "vehicles", v.id, "expenseLogs"),
          orderBy("date", "desc")
        )
      ),
      getDocs(
        collection(client.db, "users", uid, "vehicles", v.id, "maintenanceRules")
      ),
    ]);

    energyLogs.push(
      ...eSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as EnergyLog)
    );
    expenseLogs.push(
      ...xSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as ExpenseLog)
    );
    maintenanceRules.push(
      ...mSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as MaintenanceRule)
    );
  }

  return { vehicles, energyLogs, expenseLogs, maintenanceRules };
}

export async function saveVehicle(uid: string, vehicle: Vehicle): Promise<void> {
  const client = getFirebaseClient();
  if (!client) return;
  await setDoc(doc(client.db, "users", uid, "vehicles", vehicle.id), vehicle);
}

export async function removeVehicle(uid: string, vehicleId: string): Promise<void> {
  const client = getFirebaseClient();
  if (!client) return;
  await deleteDoc(doc(client.db, "users", uid, "vehicles", vehicleId));
}

export async function saveEnergyLog(uid: string, log: EnergyLog): Promise<void> {
  const client = getFirebaseClient();
  if (!client) return;
  await setDoc(
    doc(client.db, "users", uid, "vehicles", log.vehicleId, "energyLogs", log.id),
    log
  );
}

export async function saveExpenseLog(uid: string, log: ExpenseLog): Promise<void> {
  const client = getFirebaseClient();
  if (!client) return;
  await setDoc(
    doc(client.db, "users", uid, "vehicles", log.vehicleId, "expenseLogs", log.id),
    log
  );
}

export async function saveMaintenanceRule(
  uid: string,
  rule: MaintenanceRule
): Promise<void> {
  const client = getFirebaseClient();
  if (!client) return;
  await setDoc(
    doc(
      client.db,
      "users",
      uid,
      "vehicles",
      rule.vehicleId,
      "maintenanceRules",
      rule.id
    ),
    rule
  );
}
