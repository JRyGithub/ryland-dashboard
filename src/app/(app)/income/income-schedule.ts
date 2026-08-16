import type { IncomeRow } from "./types";

// Wage = ongoing annual rate ÷ 12, using each person's most recent wage
// entry regardless of whatever period is selected (spec.md §7.2, §11) —
// shared between the Income page and the Dashboard's cashflow summary/trend.
export const monthlyWageByPerson = (income: IncomeRow[]): Map<string, number> => {
  const latestWageRows = [...income]
    .filter((row) => row.kind === "wage")
    .sort((a, b) => b.received_on.localeCompare(a.received_on));

  const map = new Map<string, number>();
  for (const row of latestWageRows) {
    if (!map.has(row.user_id)) {
      map.set(row.user_id, Number(row.amount) / 12);
    }
  }
  return map;
};

export const otherIncomeInMonth = (
  income: IncomeRow[],
  year: number,
  month: number,
): number => {
  const prefix = `${year}-${String(month).padStart(2, "0")}`;
  return income
    .filter((row) => row.kind === "other" && row.received_on.startsWith(prefix))
    .reduce((total, row) => total + Number(row.amount), 0);
};
