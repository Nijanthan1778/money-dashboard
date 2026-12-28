import type { Db } from "./db.ts";

export type Totals = { incomePaise: number; expensePaise: number; investmentPaise: number };
export type MonthTotals = Totals & { month: string };

// The kind of the category decides how a row counts. Amounts are signed, so a
// refund makes expenses smaller by itself. Transfers are in none of the sums.
const SUMS = `
  COALESCE(SUM(CASE WHEN kind = 'income'     THEN  amount_paise END), 0) AS incomePaise,
  COALESCE(SUM(CASE WHEN kind = 'expense'    THEN -amount_paise END), 0) AS expensePaise,
  COALESCE(SUM(CASE WHEN kind = 'investment' THEN -amount_paise END), 0) AS investmentPaise`;

export function getSummary(db: Db): { totals: Totals; months: MonthTotals[] } {
  return {
    totals: db.prepare(`SELECT ${SUMS} FROM categorised_transactions`).get() as Totals,
    months: db
      .prepare(
        `SELECT substr(date, 1, 7) AS month, ${SUMS}
         FROM categorised_transactions GROUP BY month ORDER BY month`,
      )
      .all() as MonthTotals[],
  };
}
