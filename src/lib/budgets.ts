import type { Budget } from "./types";

export function budgetsForMonth(budgets: Budget[], month: string): Budget[] {
  return budgets.filter((budget) => budget.periodMonth.slice(0, 7) === month);
}

export function replaceMonthlyBudget(budgets: Budget[], budget: Budget): Budget[] {
  const month = budget.periodMonth.slice(0, 7);
  return [
    ...budgets.filter(
      (item) =>
        item.categoryId !== budget.categoryId ||
        item.periodMonth.slice(0, 7) !== month,
    ),
    budget,
  ];
}
