import type { CategoryName } from "./categories.ts";
import type { Db } from "./db.ts";
import { FILTER_SQL, filterParams, type Filters } from "./filters.ts";

export type Totals = { incomePaise: number; expensePaise: number; investmentPaise: number };
export type MonthTotals = Totals & { month: string };
export type CategoryTotal = { category: CategoryName; expensePaise: number };
export type Counts = { income: number; expense: number; investment: number };
export type Summary = {
  totals: Totals;
  counts: Counts;
  months: MonthTotals[];
  categories: CategoryTotal[];
};

// The kind of the category decides how a row counts. Amounts are signed, so a
// refund makes expenses smaller by itself. Transfers are in none of the sums.
const SUMS = `
  COALESCE(SUM(CASE WHEN kind = 'income'     THEN  amount_paise END), 0) AS incomePaise,
  COALESCE(SUM(CASE WHEN kind = 'expense'    THEN -amount_paise END), 0) AS expensePaise,
  COALESCE(SUM(CASE WHEN kind = 'investment' THEN -amount_paise END), 0) AS investmentPaise`;

export function getSummary(db: Db, filters: Filters = {}): Summary {
  const params = filterParams(filters);
  return {
    totals: db
      .prepare(`SELECT ${SUMS} FROM categorised_transactions WHERE ${FILTER_SQL}`)
      .get(params) as Totals,
    counts: db
      .prepare(
        `SELECT COUNT(*) FILTER (WHERE kind = 'income')     AS income,
                COUNT(*) FILTER (WHERE kind = 'expense')    AS expense,
                COUNT(*) FILTER (WHERE kind = 'investment') AS investment
         FROM categorised_transactions WHERE ${FILTER_SQL}`,
      )
      .get(params) as Counts,
    months: db
      .prepare(
        `SELECT substr(date, 1, 7) AS month, ${SUMS}
         FROM categorised_transactions WHERE ${FILTER_SQL}
         GROUP BY month ORDER BY month`,
      )
      .all(params) as MonthTotals[],
    // Only expense categories, so these always add up to totals.expensePaise.
    categories: db
      .prepare(
        `SELECT category, -SUM(amount_paise) AS expensePaise
         FROM categorised_transactions WHERE kind = 'expense' AND ${FILTER_SQL}
         GROUP BY category ORDER BY expensePaise DESC, category`,
      )
      .all(params) as CategoryTotal[],
  };
}
