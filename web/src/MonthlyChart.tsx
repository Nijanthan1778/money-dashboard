import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { MonthTotals } from "./api";
import { formatMonth, formatPaise, formatPaiseShort } from "./format";

export function MonthlyChart({ months }: { months: MonthTotals[] }) {
  return (
    <ResponsiveContainer width="100%" height={340}>
      <BarChart data={months} barGap={2} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--grid)" />
        <XAxis dataKey="month" tickFormatter={formatMonth} tickLine={false} stroke="var(--text-muted)" />
        <YAxis tickFormatter={formatPaiseShort} tickLine={false} axisLine={false} stroke="var(--text-muted)" />
        <Tooltip
          itemSorter={() => 0}
          cursor={{ fill: "var(--grid)", opacity: 0.5 }}
          labelFormatter={(month) => formatMonth(String(month))}
          formatter={(value) => formatPaise(Number(value))}
          itemStyle={{ color: "var(--text)" }}
        />
        <Legend itemSorter={null} formatter={(name) => <span style={{ color: "var(--text)" }}>{name}</span>} />
        <Bar dataKey="incomePaise" name="Income" fill="var(--series-1)" maxBarSize={22} radius={[4, 4, 0, 0]} />
        <Bar dataKey="expensePaise" name="Expenses" fill="var(--series-2)" maxBarSize={22} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
