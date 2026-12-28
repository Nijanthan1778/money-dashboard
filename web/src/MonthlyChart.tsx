import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMonth, formatPaise, formatPaiseShort } from "./format";

export type MonthTotal = { month: string; inPaise: number; outPaise: number };

export function MonthlyChart({ months }: { months: MonthTotal[] }) {
  return (
    <ResponsiveContainer width="100%" height={340}>
      <BarChart data={months} barGap={2} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--grid)" />
        <XAxis dataKey="month" tickFormatter={formatMonth} tickLine={false} stroke="var(--text-muted)" />
        <YAxis tickFormatter={formatPaiseShort} tickLine={false} axisLine={false} stroke="var(--text-muted)" />
        <Tooltip
          cursor={{ fill: "var(--grid)", opacity: 0.5 }}
          labelFormatter={(month) => formatMonth(String(month))}
          formatter={(value) => formatPaise(Number(value))}
          itemStyle={{ color: "var(--text)" }}
        />
        <Legend formatter={(name) => <span style={{ color: "var(--text)" }}>{name}</span>} />
        <Bar dataKey="inPaise" name="Money in" fill="var(--series-1)" maxBarSize={22} radius={[4, 4, 0, 0]} />
        <Bar dataKey="outPaise" name="Money out" fill="var(--series-2)" maxBarSize={22} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
