export type Totals = { incomePaise: number; expensePaise: number; investmentPaise: number };
export type MonthTotals = Totals & { month: string };
export type Summary = { totals: Totals; months: MonthTotals[] };

export async function fetchSummary(): Promise<Summary> {
  const res = await fetch("/api/summary");
  if (!res.ok) throw new Error(`The server answered with status ${res.status}`);
  return res.json();
}
