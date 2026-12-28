import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ANIMATION_MS, CLICK_AREA } from "./bars";
import type { CategoryTotal } from "./api";
import { formatPaise, formatPaiseShort } from "./format";

// The colours only separate the bars. The name beside each bar says what it is.
const COLORS = ["#ff8064", "#f29000", "#7cb10d", "#83c19f"];
const ROW_HEIGHT = 22; // the smallest; rows grow to fill the card
const AXIS_HEIGHT = 30;

type Props = { categories: CategoryTotal[]; onOpen: (category: string) => void };

export function CategoryChart({ categories, onOpen }: Props) {
  // Recharts restarts its animation for every new array, so make one only when the bars change.
  const bars = useMemo(
    () => categories.map((c, i) => ({ ...c, fill: COLORS[i % COLORS.length] })),
    [categories],
  );

  return (
    <div className="chart" style={{ minHeight: bars.length * ROW_HEIGHT + AXIS_HEIGHT }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          key={JSON.stringify(bars)} // new numbers make a new chart, so the bars grow from zero again
          data={bars}
          layout="vertical"
          barCategoryGap="20%" // thicker bars on a taller screen
          margin={{ top: 0, right: 92, bottom: 0, left: 0 }}
        >
          <CartesianGrid horizontal={false} stroke="var(--line)" />
          {/* No text, the amounts are already shown. It only marks the row under the mouse. */}
          <Tooltip content={() => null} cursor={{ fill: "var(--line)", opacity: 0.5 }} />
          <XAxis
            type="number"
            tickFormatter={formatPaiseShort}
            tickLine={false}
            axisLine={false}
            tickCount={4}
            height={AXIS_HEIGHT}
            stroke="var(--text-soft)"
          />
          <YAxis
            type="category"
            dataKey="category"
            width={112}
            tickLine={false}
            interval={0}
            stroke="var(--text)"
            onClick={(tick) => onOpen(tick.value)}
          />
          <Bar
            dataKey="expensePaise"
            maxBarSize={36}
            radius={[0, 3, 3, 0]}
            animationDuration={ANIMATION_MS}
            background={CLICK_AREA}
            onClick={(bar) => onOpen(bar.payload.category)}
          >
            <LabelList
              dataKey="expensePaise"
              position="right"
              formatter={(paise) => formatPaise(Number(paise))}
              className="bar-amount"
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
