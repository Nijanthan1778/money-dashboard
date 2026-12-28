import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import { ANIMATION_MS } from "./animation";
import type { MonthTotals } from "./api";
import { formatMonth, formatMonthShort, formatPaise, formatPaiseShort } from "./format";

export function MonthlyChart({ months }: { months: MonthTotals[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        key={JSON.stringify(months)} // new numbers make a new chart, so the bars grow from zero again
        data={months}
        barGap={2}
        margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
      >
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis dataKey="month" tickFormatter={formatMonthShort} tickLine={false} stroke="var(--text-soft)" />
        <YAxis tickFormatter={formatPaiseShort} tickLine={false} axisLine={false} stroke="var(--text-soft)" />
        <Tooltip content={MonthDetails} cursor={{ fill: "var(--line)", opacity: 0.5 }} />
        <Bar
          dataKey="incomePaise"
          fill="var(--income)"
          maxBarSize={22}
          radius={[3, 3, 0, 0]}
          animationDuration={ANIMATION_MS}
        />
        <Bar
          dataKey="expensePaise"
          fill="var(--expense)"
          maxBarSize={22}
          radius={[3, 3, 0, 0]}
          animationDuration={ANIMATION_MS}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

function MonthDetails({ active, payload }: TooltipContentProps) {
  const month = payload?.[0]?.payload as MonthTotals | undefined;
  if (!active || !month) return null;
  return (
    <div className="tooltip">
      <strong>{formatMonth(month.month)}</strong>
      <span className="key income">Income</span>
      <span>{formatPaise(month.incomePaise)}</span>
      <span className="key expense">Expenses</span>
      <span>{formatPaise(month.expensePaise)}</span>
      <span>Net</span>
      <span>{formatPaise(month.incomePaise - month.expensePaise)}</span>
    </div>
  );
}
