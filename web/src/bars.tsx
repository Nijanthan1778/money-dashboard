import { useEffect, useRef, type CSSProperties } from "react";
import { Rectangle, useActiveTooltipLabel, type BarShapeProps } from "recharts";

/** An invisible bar as long as the chart, behind each real bar. Short bars are hard to click. */
export const CLICK_AREA = { fill: "transparent" };

/**
 * Recharts builds all bars again each time the chart renders, and then they grow again. So each
 * chart is kept with "useMemo" until its numbers change. This gives it the newest "onOpen".
 */
export function useLatest<T>(value: T) {
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  });
  return latest;
}

/** For the "shape" of a <Bar>. */
export const drawBar = (bar: BarShapeProps) => <GrowingBar {...bar} />;

/**
 * The bars grow one after another (see ".bar" in styles.css). While the mouse is on one month
 * or category, the others are pale.
 */
function GrowingBar(bar: BarShapeProps) {
  const underMouse = useActiveTooltipLabel(); // a month or a category
  const { month, category } = bar.payload;
  const isPale = underMouse !== undefined && underMouse !== (month ?? category);
  return (
    <g
      className="bar"
      data-pale={isPale || undefined}
      style={{ "--order": bar.index } as CSSProperties}
    >
      <Rectangle {...bar} />
    </g>
  );
}
