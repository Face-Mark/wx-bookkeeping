import { defineStore } from "pinia";
import { ref, computed } from "vue";
import type { BudgetItem, Milestone, MilestoneStatus, Project } from "@/types";
import { storageGet, storageSet } from "@/services/storage";
import { createId, nowISO, toDateInput } from "@/utils/id";
import { useLedgerStore } from "./ledger";
import { calcNetExpense } from "@/services/budget";

export const useProjectStore = defineStore("project", () => {
  const projects = ref<Project[]>([]);
  const budgetItems = ref<BudgetItem[]>([]);
  const milestones = ref<Milestone[]>([]);

  function load() {
    projects.value = storageGet<Project[]>("projects", []);
    budgetItems.value = storageGet<BudgetItem[]>("budget_items", []);
    milestones.value = storageGet<Milestone[]>("milestones", []);
  }

  function persistProjects() {
    storageSet("projects", projects.value);
  }
  function persistBudgets() {
    storageSet("budget_items", budgetItems.value);
  }
  function persistMilestones() {
    storageSet("milestones", milestones.value);
  }

  const currentProject = computed(
    () =>
      projects.value.find((p) => p.current && p.status !== "archived") ||
      projects.value.find((p) => p.status !== "archived")
  );

  function setCurrent(id: string) {
    projects.value = projects.value.map((p) => ({
      ...p,
      current: p.id === id,
      updatedAt: nowISO(),
    }));
    persistProjects();
  }

  function upsertProject(
    payload: Partial<Project> & { name: string }
  ): Project {
    const now = nowISO();
    if (payload.id) {
      const i = projects.value.findIndex((p) => p.id === payload.id);
      if (i >= 0) {
        projects.value[i] = {
          ...projects.value[i],
          ...payload,
          updatedAt: now,
        } as Project;
        persistProjects();
        return projects.value[i];
      }
    }
    const project: Project = {
      id: createId("prj"),
      name: payload.name,
      address: payload.address,
      startDate: payload.startDate || toDateInput(),
      endDate: payload.endDate,
      status: payload.status || "preparing",
      totalBudgetCents: payload.totalBudgetCents || 0,
      current: projects.value.filter((p) => p.status !== "archived").length === 0,
      createdAt: now,
      updatedAt: now,
    };
    projects.value.push(project);
    if (project.current) setCurrent(project.id);
    else persistProjects();
    return project;
  }

  function archiveProject(id: string) {
    const i = projects.value.findIndex((p) => p.id === id);
    if (i < 0) return;
    projects.value[i] = {
      ...projects.value[i],
      status: "archived",
      current: false,
      updatedAt: nowISO(),
    };
    const next = projects.value.find((p) => p.status !== "archived");
    if (next) setCurrent(next.id);
    else persistProjects();
  }

  function deleteProject(id: string): { ok: boolean; reason?: string } {
    const ledger = useLedgerStore();
    const has = ledger.query({ projectId: id }).length > 0;
    if (has) return { ok: false, reason: "有流水，请先归档" };
    projects.value = projects.value.filter((p) => p.id !== id);
    budgetItems.value = budgetItems.value.filter((b) => b.projectId !== id);
    milestones.value = milestones.value.filter((m) => m.projectId !== id);
    persistProjects();
    persistBudgets();
    persistMilestones();
    return { ok: true };
  }

  function projectRecords(projectId: string) {
    return useLedgerStore().query({ bookType: "renovation", projectId });
  }

  function spentOf(projectId: string) {
    return calcNetExpense(projectRecords(projectId));
  }

  function budgetsOf(projectId: string) {
    return budgetItems.value.filter((b) => b.projectId === projectId);
  }

  function saveBudgetItem(
    payload: Partial<BudgetItem> & { projectId: string; budgetCents: number }
  ) {
    const now = nowISO();
    if (payload.id) {
      const i = budgetItems.value.findIndex((b) => b.id === payload.id);
      if (i >= 0) {
        budgetItems.value[i] = {
          ...budgetItems.value[i],
          ...payload,
          updatedAt: now,
        } as BudgetItem;
        persistBudgets();
        return budgetItems.value[i];
      }
    }
    const item: BudgetItem = {
      id: createId("bdg"),
      projectId: payload.projectId,
      categoryId: payload.categoryId,
      packName: payload.packName,
      budgetCents: payload.budgetCents,
      updatedAt: now,
    };
    budgetItems.value.push(item);
    persistBudgets();
    return item;
  }

  function milestonesOf(projectId: string) {
    return milestones.value
      .filter((m) => m.projectId === projectId)
      .sort((a, b) => a.planDate.localeCompare(b.planDate));
  }

  function pendingMilestoneCount(projectId: string) {
    return milestonesOf(projectId).filter(
      (m) => m.status === "pending" || m.status === "partial" || m.status === "overdue"
    ).length;
  }

  function upsertMilestone(
    payload: Partial<Milestone> & {
      projectId: string;
      title: string;
      planAmountCents: number;
      planDate: string;
    }
  ) {
    const now = nowISO();
    let status: MilestoneStatus = payload.status || "pending";
    const paid = payload.paidAmountCents ?? 0;
    if (paid <= 0) status = "pending";
    else if (paid < payload.planAmountCents) status = "partial";
    else status = "paid";
    if (
      status !== "paid" &&
      payload.planDate < toDateInput() &&
      paid < payload.planAmountCents
    ) {
      status = "overdue";
    }

    if (payload.id) {
      const i = milestones.value.findIndex((m) => m.id === payload.id);
      if (i >= 0) {
        milestones.value[i] = {
          ...milestones.value[i],
          ...payload,
          paidAmountCents: paid,
          status,
          updatedAt: now,
        } as Milestone;
        persistMilestones();
        return milestones.value[i];
      }
    }
    const m: Milestone = {
      id: createId("ms"),
      projectId: payload.projectId,
      title: payload.title,
      planAmountCents: payload.planAmountCents,
      planDate: payload.planDate,
      paidAmountCents: paid,
      paidDate: payload.paidDate,
      status,
      recordIds: payload.recordIds || [],
      createdAt: now,
      updatedAt: now,
    };
    milestones.value.push(m);
    persistMilestones();
    return m;
  }

  function attachRecordToMilestone(milestoneId: string, recordId: string, payCents: number) {
    const i = milestones.value.findIndex((m) => m.id === milestoneId);
    if (i < 0) return;
    const m = milestones.value[i];
    const recordIds = Array.from(new Set([...m.recordIds, recordId]));
    const paidAmountCents = m.paidAmountCents + payCents;
    upsertMilestone({
      ...m,
      recordIds,
      paidAmountCents,
      paidDate: toDateInput(),
    });
  }

  return {
    projects,
    budgetItems,
    milestones,
    currentProject,
    load,
    setCurrent,
    upsertProject,
    archiveProject,
    deleteProject,
    projectRecords,
    spentOf,
    budgetsOf,
    saveBudgetItem,
    milestonesOf,
    pendingMilestoneCount,
    upsertMilestone,
    attachRecordToMilestone,
  };
});
