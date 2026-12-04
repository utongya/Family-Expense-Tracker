import test from "node:test";
import assert from "node:assert/strict";
import { sortExpenses } from "../src/lib/expense-sort.ts";

const categories = [
  { id: "food", name: "อาหาร", icon: "utensils" },
  { id: "home", name: "บ้าน", icon: "house" },
];
const members = { a: "อร", b: "กานต์" };
const memberName = (id) => members[id] ?? "อดีตสมาชิก";
const expenses = [
  { id: "one", categoryId: "food", userId: "a", amount: 20, date: "2026-12-01", note: "" },
  { id: "two", categoryId: "home", userId: "b", amount: 100, date: "2026-12-03", note: "" },
  { id: "three", categoryId: "food", userId: "b", amount: 3, date: "2026-12-02", note: "" },
];
const ids = (column, direction) =>
  sortExpenses(expenses, categories, memberName, column, direction).map((expense) => expense.id);

test("sorts dates and numeric amounts in either direction without mutating input", () => {
  assert.deepEqual(ids("date", "descending"), ["two", "three", "one"]);
  assert.deepEqual(ids("date", "ascending"), ["one", "three", "two"]);
  assert.deepEqual(ids("amount", "descending"), ["two", "one", "three"]);
  assert.deepEqual(ids("amount", "ascending"), ["three", "one", "two"]);
  assert.deepEqual(expenses.map((expense) => expense.id), ["one", "two", "three"]);
});

test("sorts by displayed Thai category and member names, preserving ties", () => {
  assert.deepEqual(ids("category", "ascending"), ["two", "one", "three"]);
  assert.deepEqual(ids("category", "descending"), ["one", "three", "two"]);
  assert.deepEqual(ids("member", "ascending"), ["two", "three", "one"]);
  assert.deepEqual(ids("member", "descending"), ["one", "two", "three"]);
});

test("sorts missing categories and former members by their displayed fallback names", () => {
  const unknown = { id: "unknown", categoryId: "missing", amount: 1, date: "2026-12-01", note: "" };
  assert.deepEqual(
    sortExpenses([expenses[0], unknown], categories, memberName, "category", "ascending").map((item) => item.id),
    ["unknown", "one"],
  );
  assert.deepEqual(
    sortExpenses([expenses[0], unknown], categories, memberName, "member", "ascending").map((item) => item.id),
    ["unknown", "one"],
  );
});
