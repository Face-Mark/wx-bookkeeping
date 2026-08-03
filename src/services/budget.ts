import type { AppSettings, LedgerRecord } from "@/types";

export interface BudgetProgress {
  spentCents: number;
  budgetCents: number;
  remainCents: number;
  percent: number;
  over: boolean;
  level: "ok" | "warn" | "danger";
}

export function calcNetExpense(records: LedgerRecord[]): number {
  return records.reduce((sum, r) => {
    if (r.deletedAt) return sum;
    return sum + (r.direction === "expense" ? r.amountCents : -r.amountCents);
  }, 0);
}

export function calcBudgetProgress(
  spentCents: number,
  budgetCents: number,
  settings: Pick<AppSettings, "overBudgetWarnPercent" | "allowOverBudgetPercent">
): BudgetProgress {
  const allow = Math.round(
    (budgetCents * (settings.allowOverBudgetPercent || 0)) / 100
  );
  const limit = budgetCents + allow;
  const remainCents = limit - spentCents;
  const percent =
    budgetCents <= 0 ? 0 : Math.min(999, Math.round((spentCents / budgetCents) * 100));
  const over = spentCents > limit;
  let level: BudgetProgress["level"] = "ok";
  if (over || percent >= 100) level = "danger";
  else if (percent >= settings.overBudgetWarnPercent) level = "warn";
  return { spentCents, budgetCents, remainCents, percent, over, level };
}
