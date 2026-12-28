import { IconSparkles } from "@tabler/icons-react";
import type { Summary } from "./api";
import { formatMonth, formatPaise } from "./format";

/** One or two facts from the numbers on the page. */
export function Insight({ months, categories, totals }: Omit<Summary, "counts">) {
  const [topMonth] = [...months].sort((a, b) => b.expensePaise - a.expensePaise);
  const [topCategory] = categories; // the server sends the biggest first
  if (!topMonth || !topCategory || totals.expensePaise <= 0) return null;
  const share = Math.round((topCategory.expensePaise / totals.expensePaise) * 100);

  return (
    <p className="insight">
      <IconSparkles size={18} aria-hidden />
      <span>
        {months.length > 1 && (
          <>
            <b>{formatMonth(topMonth.month)}</b> was your biggest month for expenses, at{" "}
            {formatPaise(topMonth.expensePaise)}.{" "}
          </>
        )}
        <b>{topCategory.category}</b> is your biggest category, {share}% of all expenses.
      </span>
    </p>
  );
}
