import type { BillFrequency } from "@/infrastructure/queries/bills";

const toIso = (date: Date) => date.toISOString().slice(0, 10);

export const daysUntil = (dateIso: string, today: Date) => {
  const due = new Date(`${dateIso}T00:00:00`);
  const diffMs = due.getTime() - new Date(today.toDateString()).getTime();
  return Math.round(diffMs / 86_400_000);
};

const clampedMonthDate = (year: number, month: number, day: number) => {
  const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(day, lastDayOfMonth));
};

// Next occurrence on/after `today`, given the bill's recurrence rule —
// used for sorting/display only, not for paid-status (see isPaidThisPeriod).
export const nextDueDate = (
  bill: { frequency: BillFrequency; dueDay: number | null; dueDate: string | null },
  today = new Date(),
): string | null => {
  const todayIso = toIso(today);

  if (bill.frequency === "one_off") {
    return bill.dueDate;
  }

  if (bill.frequency === "monthly") {
    if (!bill.dueDay) return null;
    const thisMonth = clampedMonthDate(
      today.getFullYear(),
      today.getMonth(),
      bill.dueDay,
    );
    if (toIso(thisMonth) >= todayIso) return toIso(thisMonth);
    const nextMonth = clampedMonthDate(
      today.getFullYear(),
      today.getMonth() + 1,
      bill.dueDay,
    );
    return toIso(nextMonth);
  }

  // yearly
  if (!bill.dueDate) return null;
  const anchor = new Date(`${bill.dueDate}T00:00:00`);
  const thisYear = new Date(
    today.getFullYear(),
    anchor.getMonth(),
    anchor.getDate(),
  );
  if (toIso(thisYear) >= todayIso) return toIso(thisYear);
  const nextYear = new Date(
    today.getFullYear() + 1,
    anchor.getMonth(),
    anchor.getDate(),
  );
  return toIso(nextYear);
};

// "Resets next month for recurring bills" (spec.md §7.4): rather than a
// scheduled job flipping a boolean back to false, paid status is derived
// from whether last_paid_on falls in the bill's current period — this
// calendar month for monthly, this calendar year for yearly, ever for
// one_off — so it resets itself the moment the period rolls over.
export const isPaidThisPeriod = (
  frequency: BillFrequency,
  lastPaidOn: string | null,
  today = new Date(),
): boolean => {
  if (!lastPaidOn) return false;
  if (frequency === "one_off") return true;

  const paidOn = new Date(`${lastPaidOn}T00:00:00`);
  if (frequency === "monthly") {
    return (
      paidOn.getFullYear() === today.getFullYear() &&
      paidOn.getMonth() === today.getMonth()
    );
  }
  return paidOn.getFullYear() === today.getFullYear();
};

// Bill amount attributable to a given calendar month, for the Dashboard's
// cashflow summary/trend (spec.md §10 phase 6) — monthly bills count every
// month, yearly bills count only in their anchor month (every year),
// one_off bills count only in their actual due month. Independent of paid
// status: a paid bill still represents money that left the household that
// period.
export const monthlyBillTotal = (
  bills: { amount: string; frequency: BillFrequency; dueDate: string | null }[],
  year: number,
  month: number,
): number => {
  return bills.reduce((total, bill) => {
    if (bill.frequency === "monthly") return total + Number(bill.amount);
    if (!bill.dueDate) return total;

    const due = new Date(`${bill.dueDate}T00:00:00`);
    if (bill.frequency === "yearly") {
      return due.getMonth() === month - 1 ? total + Number(bill.amount) : total;
    }
    return due.getFullYear() === year && due.getMonth() === month - 1
      ? total + Number(bill.amount)
      : total;
  }, 0);
};
