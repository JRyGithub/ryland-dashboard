"use client";

import { useMemo } from "react";
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { BILLS_COLOR, EXPENDITURE_COLOR, INCOME_COLOR } from "./cashflow-trend-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency } from "@/lib/format";

export type CashflowBreakdownPeriod = "month" | "year";

export const CashflowBreakdownPieChart = ({
  income,
  bills,
  expenditure,
  period,
  onPeriodChange,
}: {
  income: number;
  bills: number;
  expenditure: number;
  period: CashflowBreakdownPeriod;
  onPeriodChange: (period: CashflowBreakdownPeriod) => void;
}) => {
  const data = useMemo(
    () =>
      [
        { name: "Income", value: income, color: INCOME_COLOR },
        { name: "Bills", value: bills, color: BILLS_COLOR },
        { name: "Expenditure", value: expenditure, color: EXPENDITURE_COLOR },
      ].filter((row) => row.value > 0),
    [income, bills, expenditure],
  );

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Income vs. bills vs. expenditure</CardTitle>
        <Tabs value={period} onValueChange={(value) => onPeriodChange(value as CashflowBreakdownPeriod)}>
          <TabsList>
            <TabsTrigger value="month">Month</TabsTrigger>
            <TabsTrigger value="year">Year</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No income, bills, or expenditure for this {period}.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  color: "var(--popover-foreground)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                formatter={(value) => formatCurrency(Number(value))}
              />
              <Legend
                wrapperStyle={{ fontSize: 12, color: "var(--muted-foreground)" }}
              />
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={56}
                outerRadius={88}
                paddingAngle={2}
                stroke="var(--card)"
                strokeWidth={2}
              >
                {data.map((row) => (
                  <Cell key={row.name} fill={row.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};
