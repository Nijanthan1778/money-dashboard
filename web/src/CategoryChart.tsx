import { useMemo } from "react";
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CLICK_AREA, drawBar, useLatest } from "./bars";
import type { CategoryTotal } from "./api";
import { formatPaise } from "./format";

const ROW_HEIGHT = 26; // the smallest; rows grow to fill the card

type Props = { categories: CategoryTotal[]; onOpen: (category: string) => void };

export function CategoryChart({ categories, onOpen }: Props) {
  const latestOnOpen = useLatest(onOpen);
  return useMemo(() => {
    const bars = categories.map((c, i) => ({
      ...c,
      // More money back than spent is a negative total. It gets no bar, so all bars start at zero.
      barPaise: Math.max(0, c.expensePaise),
      fill: i === 0 ? "var(--violet)" : "var(--violet-soft)", // the biggest category is dark
    }));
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
            <Tooltip content={() => null} cursor={{ fill: "var(--hover)", stroke: "none", radius: 8 }} />
            <XAxis type="number" hide /> {/* each bar shows its own amount */}
            <YAxis
              type="category"
              dataKey="category"
              width={118}
              tickLine={false}
              axisLine={false}
              interval={0}
              stroke="var(--text)"
              onClick={(tick) => latestOnOpen.current(tick.value)}
            />
            <Bar
              dataKey="barPaise"
              maxBarSize={20}
              radius={[3, 6, 6, 3]}
              isAnimationActive={false} // styles.css does it
              shape={drawBar}
              background={CLICK_AREA}
              onClick={(bar) => latestOnOpen.current(bar.payload.category)}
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
  }, [categories]);
}
