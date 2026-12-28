import { SparkleIcon } from "@phosphor-icons/react";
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
      <SparkleIcon size={18} aria-hidden />
      {/* The key fades the text in again when the facts change. */}
      <span key={`${topMonth.month} ${topMonth.expensePaise} ${topCategory.category} ${share}`}>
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
