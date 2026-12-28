import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "./app.ts";
import { openDb, type Db } from "./db.ts";
import { importFiles } from "./importer/index.ts";
import { getSummary } from "./summary.ts";
import type { TransactionPage } from "./transactions.ts";

const dataDir = fileURLToPath(new URL("../../data", import.meta.url));
let db: Db;
let app: ReturnType<typeof buildApp>;

beforeAll(() => {
  db = openDb(":memory:");
  importFiles(db, dataDir);
  app = buildApp(db, { data: dataDir, web: dataDir });
});

const get = (query: Record<string, string>) =>
  app.inject({ method: "GET", url: "/api/transactions", query });
const list = async (query: Record<string, string> = {}) =>
  (await get(query)).json<TransactionPage>();

async function everyPage(query: Record<string, string> = {}) {
  const { total, pageSize } = await list(query);
  const rows = [];
  for (let page = 1; page <= Math.ceil(total / pageSize); page++) {
    rows.push(...(await list({ ...query, page: String(page) })).rows);
  }
  return rows;
}

describe("GET /api/transactions", () => {
  it.each(["7", "50", "333"])("shows every transaction once with %s per page", async (pageSize) => {
    expect((await list({ pageSize })).rows).toHaveLength(Number(pageSize));
    const rows = await everyPage({ pageSize });
    expect(rows).toHaveLength(804);
    expect(new Set(rows.map((r) => r.id)).size).toBe(804);
    const dates = rows.map((r) => r.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("lists the same transactions that the dashboard counts", async () => {
    const filters = { from: "2026-05-01", to: "2026-05-31", account: "card" } as const;
    const { categories } = getSummary(db, filters);
    expect(categories.length).toBeGreaterThan(0);
    for (const { category, expensePaise } of categories) {
      const rows = await everyPage({ ...filters, category });
      expect(rows.reduce((sum, r) => sum - r.amountPaise, 0)).toBe(expensePaise);
    }
  });

  it("searches the description and the shop name, in small or capital letters", async () => {
    expect((await list({ search: "petal florist" })).total).toBe(7);
    expect((await list({ search: "  PETAL  " })).total).toBe(7);
    expect((await list({ search: "petal", account: "bank" })).total).toBe(2);
  });

  it("treats % and _ as normal characters", async () => {
    expect((await list({ search: "%" })).total).toBe(0);
    expect((await list({ search: "_" })).total).toBe(0);
  });

  it("shows 50 per page when no size is chosen", async () => {
    expect(await list()).toMatchObject({ page: 1, pageSize: 50, total: 804 });
  });

  it("returns no rows after the last page", async () => {
    expect(await list({ page: "18" })).toMatchObject({ rows: [], total: 804 });
  });

  it("refuses a page, category or date that is not valid", async () => {
    const wrong: Array<Record<string, string>> = [
      { page: "0" },
      { page: "two" },
      { pageSize: "0" },
      { pageSize: "2.5" },
      { pageSize: "1001" },
      { category: "Flowers" },
      { from: "2026-02-31" },
    ];
    for (const query of wrong) expect((await get(query)).statusCode).toBe(400);
  });
});
