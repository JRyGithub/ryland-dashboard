"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { CashflowTrendChart } from "./cashflow-trend-chart";
import {
  CashflowBreakdownPieChart,
  type CashflowBreakdownPeriod,
} from "./cashflow-breakdown-pie-chart";
import { CategoryBreakdownChart } from "../expenditures/category-breakdown-chart";
import { monthlyWageByPerson, otherIncomeInMonth } from "../income/income-schedule";
import {
  daysUntil,
  isPaidThisPeriod,
  monthlyBillTotal,
  nextDueDate,
} from "../bills/bill-schedule";
import { getCategoryColor } from "@/lib/category-colors";
import { formatCurrency, monthName } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useGetIncome } from "@/infrastructure/hooks/use-get-income";
import { useGetBills } from "@/infrastructure/hooks/use-get-bills";
import { useGetTransactions } from "@/infrastructure/hooks/use-get-transactions";
import { useGetCategories } from "@/infrastructure/hooks/use-get-categories";
import { useGetHouseholdMembers } from "@/infrastructure/hooks/use-get-household-members";
import { useGetTodoLists } from "@/infrastructure/hooks/use-get-todo-lists";
import { useGetTodoItems } from "@/infrastructure/hooks/use-get-todo-items";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const TREND_MONTHS = 6;
const DUE_SOON_DAYS = 7;

const monthPrefix = (year: number, month: number) =>
  `${year}-${String(month).padStart(2, "0")}`;

export const DashboardClient = () => {
  const { data: members = [] } = useGetHouseholdMembers();
  const { data: incomeRows = [] } = useGetIncome();
  const { data: billRows = [] } = useGetBills();
  const { data: transactions = [] } = useGetTransactions();
  const { data: categories = [] } = useGetCategories();
  const { data: todoLists = [] } = useGetTodoLists();
  const { data: todoItems = [] } = useGetTodoItems();

  const [dueWindow, setDueWindow] = useState<"7" | "30">("7");
  const [breakdownPeriod, setBreakdownPeriod] = useState<CashflowBreakdownPeriod>("month");

  const today = useMemo(() => new Date(), []);
  const year = today.getFullYear();
  const month = today.getMonth() + 1;

  const wageByPerson = useMemo(() => monthlyWageByPerson(incomeRows), [incomeRows]);
  const wageTotal = members.reduce(
    (total, member) => total + (wageByPerson.get(member.user_id) ?? 0),
    0,
  );

  const mappedBills = useMemo(
    () =>
      billRows.map((bill) => ({
        amount: bill.amount,
        frequency: bill.frequency,
        dueDate: bill.due_date,
      })),
    [billRows],
  );

  const monthTransactions = useMemo(
    () =>
      transactions.filter((transaction) =>
        transaction.occurred_on.startsWith(monthPrefix(year, month)),
      ),
    [transactions, year, month],
  );

  const otherTotal = otherIncomeInMonth(incomeRows, year, month);
  const incomeTotal = wageTotal + otherTotal;
  const billsTotal = monthlyBillTotal(mappedBills, year, month);
  const expenditureTotal = monthTransactions.reduce(
    (total, transaction) => total + Number(transaction.amount),
    0,
  );
  const netTotal = incomeTotal - billsTotal - expenditureTotal;

  // Year totals for the breakdown pie's "Year" toggle — wage is the ongoing
  // monthly rate × 12 (same current-rate assumption as everywhere else,
  // spec.md §11), other income/bills/expenditure sum every month of the
  // calendar year via the same period-derived helpers used for "this month".
  const yearTotals = useMemo(() => {
    let yearIncome = wageTotal * 12;
    let yearBills = 0;
    for (let m = 1; m <= 12; m++) {
      yearIncome += otherIncomeInMonth(incomeRows, year, m);
      yearBills += monthlyBillTotal(mappedBills, year, m);
    }
    const yearExpenditure = transactions
      .filter((transaction) => transaction.occurred_on.startsWith(`${year}-`))
      .reduce((total, transaction) => total + Number(transaction.amount), 0);
    return { income: yearIncome, bills: yearBills, expenditure: yearExpenditure };
  }, [wageTotal, incomeRows, mappedBills, transactions, year]);

  const breakdownTotals =
    breakdownPeriod === "month"
      ? { income: incomeTotal, bills: billsTotal, expenditure: expenditureTotal }
      : yearTotals;

  const trend = useMemo(() => {
    return Array.from({ length: TREND_MONTHS }, (_, i) => {
      const date = new Date(
        today.getFullYear(),
        today.getMonth() - (TREND_MONTHS - 1 - i),
        1,
      );
      const trendYear = date.getFullYear();
      const trendMonth = date.getMonth() + 1;
      const prefix = monthPrefix(trendYear, trendMonth);

      const trendIncome = wageTotal + otherIncomeInMonth(incomeRows, trendYear, trendMonth);
      const trendBills = monthlyBillTotal(mappedBills, trendYear, trendMonth);
      const trendExpenditure = transactions
        .filter((transaction) => transaction.occurred_on.startsWith(prefix))
        .reduce((total, transaction) => total + Number(transaction.amount), 0);

      return {
        label: date.toLocaleDateString("en-GB", { month: "short" }),
        income: trendIncome,
        bills: trendBills,
        expenditure: trendExpenditure,
        net: trendIncome - trendBills - trendExpenditure,
      };
    });
  }, [today, wageTotal, incomeRows, mappedBills, transactions]);

  const upcomingBills = useMemo(() => {
    const windowDays = Number(dueWindow);
    return billRows
      .map((bill) => {
        const dueOn = nextDueDate(
          { frequency: bill.frequency, dueDay: bill.due_day, dueDate: bill.due_date },
          today,
        );
        const paid = isPaidThisPeriod(bill.frequency, bill.last_paid_on, today);
        return { bill, dueOn, paid };
      })
      .filter(({ dueOn }) => dueOn !== null && daysUntil(dueOn, today) <= windowDays)
      .sort((a, b) => a.dueOn!.localeCompare(b.dueOn!));
  }, [billRows, dueWindow, today]);

  const categoriesById = useMemo(
    () =>
      new Map(categories.map((category, index) => [category.id, { category, index }])),
    [categories],
  );

  const openCountByList = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of todoItems) {
      if (item.is_done) continue;
      map.set(item.list_id, (map.get(item.list_id) ?? 0) + 1);
    }
    return map;
  }, [todoItems]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          {monthName(month)} {year} overview.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-normal text-muted-foreground">
              Income
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatCurrency(incomeTotal)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-normal text-muted-foreground">
              Bills
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatCurrency(billsTotal)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-normal text-muted-foreground">
              Expenditure
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatCurrency(expenditureTotal)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-normal text-muted-foreground">
              Net
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={cn(
                "text-2xl font-semibold",
                netTotal < 0 && "text-destructive",
              )}
            >
              {formatCurrency(netTotal)}
            </p>
          </CardContent>
        </Card>
      </div>
      <CashflowTrendChart data={trend} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Income breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-8">
              <div>
                <p className="text-xs text-muted-foreground">Wage</p>
                <p className="text-xl font-semibold">{formatCurrency(wageTotal)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Other</p>
                <p className="text-xl font-semibold">{formatCurrency(otherTotal)}</p>
              </div>
            </div>
            <div className="space-y-2">
              {members.map((member) => {
                const wage = wageByPerson.get(member.user_id) ?? 0;
                const other = incomeRows
                  .filter(
                    (row) =>
                      row.kind === "other" &&
                      row.user_id === member.user_id &&
                      row.received_on.startsWith(monthPrefix(year, month)),
                  )
                  .reduce((total, row) => total + Number(row.amount), 0);
                return (
                  <div
                    key={member.user_id}
                    className="flex items-center justify-between border-t pt-2 text-sm"
                  >
                    <span>{member.display_name}</span>
                    <span className="font-medium">{formatCurrency(wage + other)}</span>
                  </div>
                );
              })}
            </div>
            <Link
              href="/income"
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              View income
              <ArrowRightIcon className="size-3.5" />
            </Link>
          </CardContent>
        </Card>
        <CashflowBreakdownPieChart
          income={breakdownTotals.income}
          bills={breakdownTotals.bills}
          expenditure={breakdownTotals.expenditure}
          period={breakdownPeriod}
          onPeriodChange={setBreakdownPeriod}
        />
        <CategoryBreakdownChart transactions={monthTransactions} categories={categories} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Upcoming bills</CardTitle>
            <Tabs value={dueWindow} onValueChange={(value) => setDueWindow(value as typeof dueWindow)}>
              <TabsList>
                <TabsTrigger value="7">7 days</TabsTrigger>
                <TabsTrigger value="30">30 days</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent className="space-y-1">
            {upcomingBills.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing due in the next {dueWindow} days.
              </p>
            ) : (
              upcomingBills.map(({ bill, dueOn, paid }) => {
                const categoryEntry = bill.category_id
                  ? categoriesById.get(bill.category_id)
                  : undefined;
                const daysAway = daysUntil(dueOn!, today);
                const overdue = !paid && daysAway < 0;
                const dueSoon = !paid && daysAway >= 0 && daysAway <= DUE_SOON_DAYS;
                return (
                  <div
                    key={bill.id}
                    className="flex items-center justify-between border-t py-2 text-sm first:border-t-0"
                  >
                    <div className="flex items-center gap-2">
                      {categoryEntry && (
                        <span
                          className="size-2 rounded-full"
                          style={{
                            backgroundColor: getCategoryColor(
                              categoryEntry.category.color,
                              categoryEntry.index,
                            ),
                          }}
                        />
                      )}
                      <span className={cn(!paid && "font-medium")}>{bill.name}</span>
                      {overdue && <Badge variant="destructive">Overdue</Badge>}
                      {dueSoon && <Badge variant="secondary">Due soon</Badge>}
                    </div>
                    <div className="flex items-center gap-3 text-muted-foreground">
                      <span>{dueOn}</span>
                      <span className="font-medium text-foreground">
                        {formatCurrency(bill.amount)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
            <Link
              href="/bills"
              className="flex items-center gap-1 pt-2 text-sm text-muted-foreground hover:text-foreground"
            >
              View bills
              <ArrowRightIcon className="size-3.5" />
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Todos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {todoLists.length === 0 ? (
              <p className="text-sm text-muted-foreground">No todo lists yet.</p>
            ) : (
              todoLists.map((list) => (
                <Link
                  key={list.id}
                  href={`/todos/${list.id}`}
                  className="flex items-center justify-between border-t py-2 text-sm first:border-t-0 hover:text-foreground"
                >
                  <span>{list.name}</span>
                  <Badge variant="secondary">
                    {openCountByList.get(list.id) ?? 0} open
                  </Badge>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
