import { useMemo } from "react";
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
import { CLICK_AREA, drawBar, useLatest } from "./bars";
import type { MonthTotals } from "./api";
import { formatMonth, formatMonthShort, formatPaise, formatPaiseShort } from "./format";

const BAR_CORNERS: [number, number, number, number] = [6, 6, 3, 3];

type Props = { months: MonthTotals[]; onOpen: (month: string) => void };

export function MonthlyChart({ months, onOpen }: Props) {
  const latestOnOpen = useLatest(onOpen);
  return useMemo(
    () => (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          key={JSON.stringify(months)} // new numbers make a new chart, so the bars grow from zero again
          data={months}
          barGap={3}
          barCategoryGap="22%"
          margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
        >
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis
            dataKey="month"
            tickFormatter={formatMonthShort}
            tickLine={false}
            axisLine={false}
            stroke="var(--text-muted)"
            onClick={(tick) => latestOnOpen.current(tick.value)}
          />
          <YAxis
            tickFormatter={formatPaiseShort}
            tickLine={false}
            axisLine={false}
            stroke="var(--text-muted)"
          />
          <Tooltip content={MonthDetails} cursor={{ fill: "var(--hover)", stroke: "none", radius: 12 }} />
          <Bar
            dataKey="incomePaise"
            background={CLICK_AREA}
            onClick={(bar) => latestOnOpen.current(bar.payload.month)}
            fill="var(--income)"
            maxBarSize={26}
            radius={BAR_CORNERS}
            isAnimationActive={false} // styles.css does it
            shape={drawBar}
          />
          <Bar
            dataKey="expensePaise"
            background={CLICK_AREA}
            onClick={(bar) => latestOnOpen.current(bar.payload.month)}
            fill="var(--expense)"
            maxBarSize={26}
            radius={BAR_CORNERS}
            isAnimationActive={false} // styles.css does it
            shape={drawBar}
          />
        </BarChart>
      </ResponsiveContainer>
    ),
    [months],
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
