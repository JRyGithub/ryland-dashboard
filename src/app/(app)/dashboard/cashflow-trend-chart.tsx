"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { CATEGORY_COLOR_PALETTE } from "@/lib/category-colors";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";

export type TrendPoint = {
  label: string;
  income: number;
  bills: number;
  expenditure: number;
  net: number;
};

export const INCOME_COLOR = CATEGORY_COLOR_PALETTE[0];
export const BILLS_COLOR = CATEGORY_COLOR_PALETTE[1];
export const EXPENDITURE_COLOR = CATEGORY_COLOR_PALETTE[2];

export const CashflowTrendChart = ({ data }: { data: TrendPoint[] }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Cashflow trend</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={data} margin={{ left: 8, right: 8 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              width={64}
              tickFormatter={(value) => formatCurrency(Number(value))}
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
            <Legend
              wrapperStyle={{ fontSize: 12, color: "var(--muted-foreground)" }}
            />
            <Bar
              dataKey="income"
              name="Income"
              fill={INCOME_COLOR}
              radius={[4, 4, 0, 0]}
              maxBarSize={20}
            />
            <Bar
              dataKey="bills"
              name="Bills"
              fill={BILLS_COLOR}
              radius={[4, 4, 0, 0]}
              maxBarSize={20}
            />
            <Bar
              dataKey="expenditure"
              name="Expenditure"
              fill={EXPENDITURE_COLOR}
              radius={[4, 4, 0, 0]}
              maxBarSize={20}
            />
            <Line
              dataKey="net"
              name="Net"
              stroke="var(--foreground)"
              strokeWidth={2}
              strokeDasharray="4 3"
              dot={{ r: 3 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};
