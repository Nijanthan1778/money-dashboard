import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "./app.ts";
import { openDb } from "./db.ts";
import { importFiles } from "./importer/index.ts";
import type { Summary } from "./summary.ts";

const dataDir = fileURLToPath(new URL("../../data", import.meta.url));
let app: ReturnType<typeof buildApp>;

beforeAll(() => {
  const db = openDb(":memory:");
  importFiles(db, dataDir);
  app = buildApp(db, { data: dataDir, web: dataDir });
});

const get = (query: string) => app.inject(`/api/summary?${query}`);
const summary = async (query: string) => (await get(query)).json<Summary>();
const sum = (rows: Array<{ expensePaise: number }>) =>
  rows.reduce((total, row) => total + row.expensePaise, 0);

describe("GET /api/summary", () => {
  it("splits everything between the two accounts", async () => {
    const all = await summary("");
    const bank = await summary("account=bank");
    const card = await summary("account=card");
    expect(bank.totals.expensePaise + card.totals.expensePaise).toBe(all.totals.expensePaise);
    expect(card.totals.incomePaise).toBe(0);
    expect(card.totals.expensePaise).toBeGreaterThan(0);
  });

  it("has months and categories that add up to the total, with any filter", async () => {
    for (const query of ["", "account=card", "from=2026-05-01&to=2026-05-31&account=bank"]) {
      const { totals, months, categories } = await summary(query);
      expect(sum(months)).toBe(totals.expensePaise);
      expect(sum(categories)).toBe(totals.expensePaise);
    }
  });

  it("refuses a date or an account that does not exist", async () => {
    for (const query of ["from=2026-02-31", "to=May", "account=cash"]) {
      expect((await get(query)).statusCode).toBe(400);
    }
  });
});
