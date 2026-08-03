import { defineStore } from "pinia";
import { ref, computed } from "vue";
import type { MaintainPlan, Vehicle } from "@/types";
import { storageGet, storageSet } from "@/services/storage";
import { createId, nowISO, toDateInput } from "@/utils/id";
import { useLedgerStore } from "./ledger";
import { useAppStore } from "./app";
import { calcNetExpense } from "@/services/budget";
import { avgConsumption, calcFullTankIntervals } from "@/services/fuel";
import { CAT } from "@/constants/categories";

export const useVehicleStore = defineStore("vehicle", () => {
  const vehicles = ref<Vehicle[]>([]);
  const maintainPlans = ref<MaintainPlan[]>([]);

  function load() {
    vehicles.value = storageGet<Vehicle[]>("vehicles", []);
    maintainPlans.value = storageGet<MaintainPlan[]>("maintain_plans", []);
  }

  function persistVehicles() {
    storageSet("vehicles", vehicles.value);
  }
  function persistMaintain() {
    storageSet("maintain_plans", maintainPlans.value);
  }

  const currentVehicle = computed(
    () =>
      vehicles.value.find((v) => v.current && !v.archived) ||
      vehicles.value.find((v) => !v.archived)
  );

  function setCurrent(id: string) {
    vehicles.value = vehicles.value.map((v) => ({
      ...v,
      current: v.id === id,
      updatedAt: nowISO(),
    }));
    persistVehicles();
  }

  function upsertVehicle(payload: Partial<Vehicle> & { name: string }): Vehicle {
    const now = nowISO();
    if (payload.id) {
      const i = vehicles.value.findIndex((v) => v.id === payload.id);
      if (i >= 0) {
        vehicles.value[i] = {
          ...vehicles.value[i],
          ...payload,
          updatedAt: now,
        } as Vehicle;
        persistVehicles();
        return vehicles.value[i];
      }
    }
    const v: Vehicle = {
      id: createId("veh"),
      name: payload.name,
      model: payload.model,
      plate: payload.plate,
      odometer: payload.odometer || 0,
      tankCapacity: payload.tankCapacity,
      fuelType: payload.fuelType || "gasoline",
      defaultOctane: payload.defaultOctane || "95#",
      insuranceDate: payload.insuranceDate,
      inspectDate: payload.inspectDate,
      roadDate: payload.roadDate,
      current: vehicles.value.filter((x) => !x.archived).length === 0,
      createdAt: now,
      updatedAt: now,
    };
    vehicles.value.push(v);
    if (v.current) setCurrent(v.id);
    else persistVehicles();
    return v;
  }

  function archiveVehicle(id: string) {
    const i = vehicles.value.findIndex((v) => v.id === id);
    if (i < 0) return;
    vehicles.value[i] = {
      ...vehicles.value[i],
      archived: true,
      current: false,
      updatedAt: nowISO(),
    };
    const next = vehicles.value.find((v) => !v.archived);
    if (next) setCurrent(next.id);
    else persistVehicles();
  }

  function updateOdometer(id: string, odo: number, force = false) {
    const i = vehicles.value.findIndex((v) => v.id === id);
    if (i < 0) return { ok: false as const, reason: "车辆不存在" };
    const prev = vehicles.value[i].odometer;
    if (odo < prev && !force) {
      return { ok: false as const, reason: "rollback", prev };
    }
    vehicles.value[i] = {
      ...vehicles.value[i],
      odometer: odo,
      updatedAt: nowISO(),
    };
    persistVehicles();
    return { ok: true as const };
  }

  function vehicleRecords(vehicleId: string) {
    return useLedgerStore().query({ bookType: "car", vehicleId });
  }

  function monthSpent(vehicleId: string) {
    const now = new Date();
    return calcNetExpense(
      vehicleRecords(vehicleId).filter((r) => {
        const d = new Date(r.occurredAt);
        return (
          d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
        );
      })
    );
  }

  function avgFuel(vehicleId: string) {
    const v = vehicles.value.find((x) => x.id === vehicleId);
    const electric = v?.fuelType === "electric";
    const fuelRecords = vehicleRecords(vehicleId).filter((r) => !!r.fuelMeta);
    const intervals = calcFullTankIntervals(fuelRecords, electric);
    return avgConsumption(intervals, 5);
  }

  function costBreakdown(vehicleId: string) {
    const settings = useAppStore().settings;
    const now = new Date();
    const monthRecs = vehicleRecords(vehicleId).filter((r) => {
      const d = new Date(r.occurredAt);
      return (
        d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
      );
    });
    const bucket = {
      energy: 0,
      maintain: 0,
      insurance: 0,
      park: 0,
      fine: 0,
      other: 0,
    };
    monthRecs.forEach((r) => {
      if (r.direction !== "expense") return;
      const id = r.subCategoryId || r.categoryId;
      if (
        id === CAT.fuel ||
        id === CAT.charge ||
        r.categoryId === CAT.energyParent
      )
        bucket.energy += r.amountCents;
      else if (r.categoryId === CAT.maintainParent || id === CAT.maintain)
        bucket.maintain += r.amountCents;
      else if (r.categoryId === CAT.insuranceParent)
        bucket.insurance += r.amountCents;
      else if (id === CAT.park) bucket.park += r.amountCents;
      else if (id === CAT.fine) {
        if (settings.includeFineInCost !== false) bucket.fine += r.amountCents;
      } else if (id === CAT.loan) {
        if (settings.includeLoanInCost) bucket.other += r.amountCents;
      } else bucket.other += r.amountCents;
    });
    return bucket;
  }

  function plansOf(vehicleId: string) {
    return maintainPlans.value.filter((p) => p.vehicleId === vehicleId);
  }

  function upsertMaintain(
    payload: Partial<MaintainPlan> & { vehicleId: string; title: string }
  ) {
    const now = nowISO();
    if (payload.id) {
      const i = maintainPlans.value.findIndex((p) => p.id === payload.id);
      if (i >= 0) {
        maintainPlans.value[i] = {
          ...maintainPlans.value[i],
          ...payload,
          updatedAt: now,
        } as MaintainPlan;
        persistMaintain();
        return maintainPlans.value[i];
      }
    }
    const plan: MaintainPlan = {
      id: createId("mnt"),
      vehicleId: payload.vehicleId,
      title: payload.title,
      lastOdo: payload.lastOdo,
      lastDate: payload.lastDate,
      cycleKm: payload.cycleKm,
      cycleMonths: payload.cycleMonths,
      nextDueDate: payload.nextDueDate,
      nextDueOdo: payload.nextDueOdo,
      createdAt: now,
      updatedAt: now,
    };
    maintainPlans.value.push(plan);
    persistMaintain();
    return plan;
  }

  function touchMaintainAfterService(
    planId: string,
    odo: number,
    date = toDateInput()
  ) {
    const plan = maintainPlans.value.find((p) => p.id === planId);
    if (!plan) return;
    let nextDueDate = plan.nextDueDate;
    let nextDueOdo = plan.nextDueOdo;
    if (plan.cycleMonths) {
      const d = new Date(date);
      d.setMonth(d.getMonth() + plan.cycleMonths);
      nextDueDate = toDateInput(d.toISOString());
    }
    if (plan.cycleKm) nextDueOdo = odo + plan.cycleKm;
    upsertMaintain({
      ...plan,
      lastOdo: odo,
      lastDate: date,
      nextDueDate,
      nextDueOdo,
    });
  }

  function nearestReminder(vehicleId: string) {
    const v = vehicles.value.find((x) => x.id === vehicleId);
    if (!v) return null as null | { text: string; date: string };
    const candidates: { text: string; date: string }[] = [];
    if (v.insuranceDate)
      candidates.push({ text: "保险到期", date: v.insuranceDate });
    if (v.inspectDate)
      candidates.push({ text: "年检到期", date: v.inspectDate });
    plansOf(vehicleId).forEach((p) => {
      if (p.nextDueDate)
        candidates.push({ text: `${p.title}保养`, date: p.nextDueDate });
    });
    candidates.sort((a, b) => a.date.localeCompare(b.date));
    return candidates[0] || null;
  }

  return {
    vehicles,
    maintainPlans,
    currentVehicle,
    load,
    setCurrent,
    upsertVehicle,
    archiveVehicle,
    updateOdometer,
    vehicleRecords,
    monthSpent,
    avgFuel,
    costBreakdown,
    plansOf,
    upsertMaintain,
    touchMaintainAfterService,
    nearestReminder,
  };
});
