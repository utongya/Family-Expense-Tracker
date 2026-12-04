import type { Category, Expense } from "./types";

export type ExpenseSortColumn = "category" | "member" | "date" | "amount";
export type ExpenseSortDirection = "ascending" | "descending";

export function sortExpenses(
  expenses: Expense[],
  categories: Category[],
  memberName: (id?: string) => string,
  column: ExpenseSortColumn,
  direction: ExpenseSortDirection,
): Expense[] {
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const collator = new Intl.Collator("th");
  const order = direction === "ascending" ? 1 : -1;

  return [...expenses].sort((a, b) => {
    switch (column) {
      case "category":
        return order * collator.compare(
          categoryNames.get(a.categoryId) ?? "ไม่ระบุ",
          categoryNames.get(b.categoryId) ?? "ไม่ระบุ",
        );
      case "member":
        return order * collator.compare(memberName(a.userId), memberName(b.userId));
      case "date":
        return order * a.date.localeCompare(b.date);
      case "amount":
        return order * (a.amount - b.amount);
    }
  });
}
