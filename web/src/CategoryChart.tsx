import { useMemo } from "react";
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ANIMATION_MS, CLICK_AREA } from "./bars";
import type { CategoryTotal } from "./api";
import { formatPaise } from "./format";

const ROW_HEIGHT = 26; // the smallest; rows grow to fill the card

type Props = { categories: CategoryTotal[]; onOpen: (category: string) => void };

export function CategoryChart({ categories, onOpen }: Props) {
  // The biggest category is dark. Recharts restarts its animation for every new array, so make
  // one only when the bars change.
  const bars = useMemo(
    () => categories.map((c, i) => ({ ...c, fill: i === 0 ? "var(--violet)" : "var(--violet-soft)" })),
    [categories],
  );

  return (
    <div className="chart" style={{ minHeight: bars.length * ROW_HEIGHT }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          key={JSON.stringify(bars)} // new numbers make a new chart, so the bars grow from zero again
          data={bars}
          layout="vertical"
          barCategoryGap="20%" // thicker bars on a taller screen
          margin={{ top: 0, right: 96, bottom: 0, left: 0 }}
        >
          {/* No text, the amounts are already shown. It only marks the row under the mouse. */}
          <Tooltip content={() => null} cursor={{ fill: "var(--hover)", radius: 8 }} />
          <XAxis type="number" hide /> {/* each bar shows its own amount */}
          <YAxis
            type="category"
            dataKey="category"
            width={118}
            tickLine={false}
            axisLine={false}
            interval={0}
            stroke="var(--text)"
            onClick={(tick) => onOpen(tick.value)}
          />
          <Bar
            dataKey="expensePaise"
            maxBarSize={20}
            radius={[3, 6, 6, 3]}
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
