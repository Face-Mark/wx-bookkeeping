import { defineStore } from "pinia";
import { computed } from "vue";
import { useAppStore } from "./app";
import { useProjectStore } from "./project";
import { useVehicleStore } from "./vehicle";
import { toDateInput } from "@/utils/id";

export const useReminderStore = defineStore("reminder", () => {
  const app = useAppStore();
  const projectStore = useProjectStore();
  const vehicleStore = useVehicleStore();

  const renovationTodos = computed(() => {
    if (!app.settings.remindEnabled) return [];
    const p = projectStore.currentProject;
    if (!p) return [];
    const n = projectStore.pendingMilestoneCount(p.id);
    if (!n) return [];
    return [{ text: `待付节点 ${n} 个`, path: "/packageReno/milestones" }];
  });

  const carTodos = computed(() => {
    if (!app.settings.remindEnabled) return [];
    const v = vehicleStore.currentVehicle;
    if (!v) return [];
    const nearest = vehicleStore.nearestReminder(v.id);
    if (!nearest) return [];
    const today = toDateInput();
    const days = Math.ceil(
      (new Date(nearest.date).getTime() - new Date(today).getTime()) /
        (24 * 3600 * 1000)
    );
    const text =
      days < 0
        ? `${nearest.text}已过期 ${-days} 天`
        : `${nearest.text}还有 ${days} 天`;
    return [{ text, path: "/packageCar/maintain", date: nearest.date }];
  });

  return { renovationTodos, carTodos };
});
