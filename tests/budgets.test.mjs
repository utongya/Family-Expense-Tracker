import test from "node:test";
import assert from "node:assert/strict";
import { budgetsForMonth, replaceMonthlyBudget } from "../src/lib/budgets.ts";

test("a new month starts without budgets and retains the previous month's history", () => {
  const history = [
    { id: "old", categoryId: "food", amount: 5000, periodMonth: "2026-11" },
  ];
  assert.deepEqual(budgetsForMonth(history, "2026-12"), []);

  const updated = replaceMonthlyBudget(history, {
    id: "new", categoryId: "food", amount: 3000, periodMonth: "2026-12",
  });
  assert.equal(budgetsForMonth(updated, "2026-11")[0].amount, 5000);
  assert.equal(budgetsForMonth(updated, "2026-12")[0].amount, 3000);
});

test("editing a category replaces its current-month budget instead of adding it", () => {
  const budgets = [
    { id: "old", categoryId: "food", amount: 5000, periodMonth: "2026-11-01" },
    { id: "food", categoryId: "food", amount: 3000, periodMonth: "2026-12-01" },
    { id: "home", categoryId: "home", amount: 2000, periodMonth: "2026-12" },
  ];
  const updated = replaceMonthlyBudget(budgets, {
    id: "food", categoryId: "food", amount: 4000, periodMonth: "2026-12",
  });
  const current = budgetsForMonth(updated, "2026-12");
  assert.equal(current.length, 2);
  assert.equal(current.find((budget) => budget.categoryId === "food").amount, 4000);
  assert.equal(current.reduce((sum, budget) => sum + budget.amount, 0), 6000);
  assert.equal(budgetsForMonth(updated, "2026-11")[0].amount, 5000);
});
