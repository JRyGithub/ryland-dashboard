"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { CategoryRow, TransactionRow } from "./types";
import { getCategoryColor } from "@/lib/category-colors";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";

export const CategoryBreakdownChart = ({
  transactions,
  categories,
}: {
  transactions: TransactionRow[];
  categories: CategoryRow[];
}) => {
  const data = useMemo(() => {
    const totals = new Map<string, number>();
    for (const transaction of transactions) {
      const key = transaction.category_id ?? "uncategorized";
      totals.set(key, (totals.get(key) ?? 0) + Number(transaction.amount));
    }

    const rows = categories.map((category, index) => ({
      name: category.name,
      amount: totals.get(category.id) ?? 0,
      color: getCategoryColor(category.color, index),
    }));

    const uncategorized = totals.get("uncategorized");
    if (uncategorized) {
      rows.push({ name: "Uncategorized", amount: uncategorized, color: "#898781" });
    }

    return rows
      .filter((row) => row.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, categories]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Spend by category</CardTitle>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No transactions match these filters.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={Math.max(data.length * 36, 80)}>
            <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24 }}>
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="name"
                width={120}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              />
              <Tooltip
                cursor={{ fill: "var(--muted)" }}
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  color: "var(--popover-foreground)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                formatter={(value) => formatCurrency(Number(value))}
              />
              <Bar dataKey="amount" radius={[0, 4, 4, 0]} maxBarSize={20}>
                {data.map((row) => (
                  <Cell key={row.name} fill={row.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};
