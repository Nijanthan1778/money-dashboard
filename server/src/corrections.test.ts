import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "./app.ts";
import { openDb, type Db } from "./db.ts";
import { importFiles } from "./importer/index.ts";
import { getSummary } from "./summary.ts";

const dataDir = fileURLToPath(new URL("../../data", import.meta.url));

let db: Db;
let app: ReturnType<typeof buildApp>;
let florist: number; // a ₹447 payment that our rules put in "Other"

beforeEach(() => {
  db = openDb(":memory:");
  importFiles(db, dataDir);
  app = buildApp(db, { data: dataDir, web: dataDir });
  florist = db
    .prepare("SELECT id FROM transactions WHERE source_id = '520100162'")
    .pluck()
    .get() as number;
});

const correct = (id: number | string, category: unknown) =>
  app.inject({ method: "PATCH", url: `/api/transactions/${id}/category`, payload: { category } });

const stored = () =>
  db
    .prepare("SELECT category, is_corrected FROM categorised_transactions WHERE id = ?")
    .get(florist);

describe("correcting a category", () => {
  it("saves the user's choice, and a second choice replaces the first", async () => {
    await correct(florist, "Shopping");
    const response = await correct(florist, "Friends & family");
    expect(response.json()).toEqual({
      id: florist,
      category: "Friends & family",
      isCorrected: true,
    });
    expect(stored()).toEqual({ category: "Friends & family", is_corrected: 1 });
  });

  it("keeps the correction when the files are loaded again", async () => {
    await correct(florist, "Shopping");
    importFiles(db, dataDir);
    expect(stored()).toEqual({ category: "Shopping", is_corrected: 1 });
  });

  it("changes the totals when the new category counts differently", async () => {
    const before = getSummary(db).totals.expensePaise;
    await correct(florist, "Transfers");
    expect(getSummary(db).totals.expensePaise).toBe(before - 44700);
  });

  it("switches the correction off when the original category is chosen again", async () => {
    await correct(florist, "Shopping");
    await correct(florist, "Other");
    expect(stored()).toEqual({ category: "Other", is_corrected: 0 });
    expect(db.prepare("SELECT category, is_active FROM category_overrides").all()).toEqual([
      { category: "Shopping", is_active: 0 },
    ]);
  });

  it("switches the correction on again when the user corrects the row again", async () => {
    await correct(florist, "Shopping");
    await correct(florist, "Other");
    await correct(florist, "Transfers");
    expect(stored()).toEqual({ category: "Transfers", is_corrected: 1 });
  });

  it("does not count a switched-off correction, also after loading again", async () => {
    const before = getSummary(db).totals;
    await correct(florist, "Transfers");
    await correct(florist, "Other");
    importFiles(db, dataDir);
    expect(getSummary(db).totals).toEqual(before);
  });

  it("refuses an unknown category or transaction", async () => {
    expect((await correct(florist, "Flowers")).statusCode).toBe(400);
    expect((await correct(florist, undefined)).statusCode).toBe(400);
    expect((await correct("abc", "Shopping")).statusCode).toBe(400);
    expect((await correct(999999, "Shopping")).statusCode).toBe(404);
    expect(stored()).toEqual({ category: "Other", is_corrected: 0 });
  });
});
