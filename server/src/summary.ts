import type { Db } from "./db.ts";

export type MonthTotal = { month: string; inPaise: number; outPaise: number };

/** Raw money in and out. Phase 2 replaces this with real income and expenses. */
export function monthlyTotals(db: Db): MonthTotal[] {
  return db
    .prepare(
      `SELECT substr(date, 1, 7) AS month,
              SUM(MAX(amount_paise, 0))  AS inPaise,
              SUM(MAX(-amount_paise, 0)) AS outPaise
       FROM transactions
       GROUP BY month
       ORDER BY month`,
    )
    .all() as MonthTotal[];
}
