import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { ANIMATION_MS } from "./animation";
import type { CategoryTotal } from "./api";
import { formatPaise, formatPaiseShort } from "./format";

// The colours only separate the bars. The name beside each bar says what it is.
const COLORS = ["#ff8064", "#f29000", "#7cb10d", "#83c19f"];
const FIRST = 8;
const ROW_HEIGHT = 34;
const AXIS_HEIGHT = 30;

export function CategoryChart({ categories }: { categories: CategoryTotal[] }) {
  const [showAll, setShowAll] = useState(false);
  // Recharts restarts its animation for every new array, so make one only when the bars change.
  const bars = useMemo(
    () =>
      categories
        .slice(0, showAll ? undefined : FIRST)
        .map((c, i) => ({ ...c, fill: COLORS[i % COLORS.length] })),
    [categories, showAll],
  );
  const hidden = categories.length - FIRST;

  return (
    <>
      <ResponsiveContainer width="100%" height={bars.length * ROW_HEIGHT + AXIS_HEIGHT}>
        <BarChart
          key={JSON.stringify(bars)} // new numbers make a new chart, so the bars grow from zero again
          data={bars}
          layout="vertical"
          margin={{ top: 0, right: 92, bottom: 0, left: 0 }}
        >
          <CartesianGrid horizontal={false} stroke="var(--line)" />
          <XAxis
            type="number"
            tickFormatter={formatPaiseShort}
            tickLine={false}
            axisLine={false}
            tickCount={4}
            height={AXIS_HEIGHT}
            stroke="var(--text-soft)"
          />
          <YAxis type="category" dataKey="category" width={112} tickLine={false} interval={0} stroke="var(--text)" />
          <Bar dataKey="expensePaise" barSize={20} radius={[0, 3, 3, 0]} animationDuration={ANIMATION_MS}>
            <LabelList
              dataKey="expensePaise"
              position="right"
              formatter={(paise) => formatPaise(Number(paise))}
              className="bar-amount"
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      {hidden > 0 && (
        <button className="link" onClick={() => setShowAll(!showAll)}>
          {showAll ? `Show only the biggest ${FIRST}` : `Show ${hidden} more`}
        </button>
      )}
    </>
  );
}
