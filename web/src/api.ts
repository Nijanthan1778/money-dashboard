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

export type Transaction = {
  id: number;
  date: string;
  description: string;
  merchant: string | null;
  account: "bank" | "card";
  category: string;
  isCorrected: boolean;
  amountPaise: number;
  repairNote: string | null;
};

/** An empty category means all categories. */
export type ListQuery = { category: string; search: string; page: number; pageSize: number };

/** The parts of the page that ask for new data. Each row has its own category list. */
export type Control = "account" | "period" | "category" | "search" | "paging" | `row-${number}`;

export type TransactionPage = { rows: Transaction[]; total: number };

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  // fetch only fails when there is no answer at all. The browser's own text is "Failed to fetch".
  const res = await fetch(url, options).catch(() => {
    throw new Error("The server does not answer. Check that the app is still running.");
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.message ?? `The server answered with status ${res.status}`);
  return body as T;
}

function lastDay(month: string): string {
  const [year, number] = month.split("-").map(Number);
  // Day 0 of the next month is the last day of this month.
  return new Date(Date.UTC(year!, number!, 0)).toISOString().slice(0, 10);
}

function filterParams({ account, fromMonth, toMonth }: Filters): URLSearchParams {
  const query = new URLSearchParams();
  if (account) query.set("account", account);
  if (fromMonth) query.set("from", `${fromMonth}-01`);
  if (toMonth) query.set("to", lastDay(toMonth));
  return query;
}

export const fetchSummary = (filters: Filters) =>
  request<Summary>(`/api/summary?${filterParams(filters)}`);

export function fetchTransactions(filters: Filters, list: ListQuery): Promise<TransactionPage> {
  const query = filterParams(filters);
  if (list.category) query.set("category", list.category);
  if (list.search) query.set("search", list.search);
  query.set("page", String(list.page));
  query.set("pageSize", String(list.pageSize));
  return request(`/api/transactions?${query}`);
}

export const fetchCategories = () => request<{ name: string }[]>("/api/categories");

export const saveCategory = (id: number, category: string) =>
  request<{ category: string; isCorrected: boolean }>(`/api/transactions/${id}/category`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category }),
  });

export const fetchLastLoad = () =>
  request<{ finishedAt: string | null }>("/api/imports/latest");

export const reloadFiles = () =>
  request<{ finishedAt: string; inserted: number }>("/api/imports", { method: "POST" });
