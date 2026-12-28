export type Totals = { incomePaise: number; expensePaise: number; investmentPaise: number };
export type MonthTotals = Totals & { month: string };
export type CategoryTotal = { category: string; expensePaise: number };
export type Summary = {
  totals: Totals;
  counts: { income: number; expense: number; investment: number };
  months: MonthTotals[];
  categories: CategoryTotal[];
};

/** Months are "2026-05". An empty string means the filter is not used. */
export type Filters = { account: "" | "bank" | "card"; fromMonth: string; toMonth: string };

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.message ?? `The server answered with status ${res.status}`);
  return body as T;
}

function lastDay(month: string): string {
  const [year, number] = month.split("-").map(Number);
  // Day 0 of the next month is the last day of this month.
  return new Date(Date.UTC(year!, number!, 0)).toISOString().slice(0, 10);
}

export function fetchSummary({ account, fromMonth, toMonth }: Filters): Promise<Summary> {
  const query = new URLSearchParams();
  if (account) query.set("account", account);
  if (fromMonth) query.set("from", `${fromMonth}-01`);
  if (toMonth) query.set("to", lastDay(toMonth));
  return request(`/api/summary?${query}`);
}

export const fetchLastLoad = () =>
  request<{ finishedAt: string | null }>("/api/imports/latest");

export const reloadFiles = () =>
  request<{ finishedAt: string; inserted: number }>("/api/imports", { method: "POST" });
