import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "./db.ts";
import { getSummary } from "./summary.ts";

let db: Db;
beforeEach(() => {
  db = openDb(":memory:");
  db.exec("INSERT INTO imports VALUES (1, '2026-01-01', 0, 0, 0)");
});

let nextId = 1;
function add(category: string, amountPaise: number, date = "2026-01-10") {
  return db
    .prepare(
      `INSERT INTO transactions
         (source, source_id, date, description, amount_paise, auto_category, import_id)
       VALUES ('bank', ?, ?, 'x', ?, ?, 1)`,
    )
    .run(String(nextId++), date, amountPaise, category).lastInsertRowid;
}

describe("getSummary", () => {
  it("keeps transfers out of the totals and investments apart from expenses", () => {
    add("Income", 100000);
    add("Rent", -30000);
    add("Transfers", -20000);
    add("Transfers", 20000);
    add("Investments", -10000);
    expect(getSummary(db).totals).toEqual({
      incomePaise: 100000,
      expensePaise: 30000,
      investmentPaise: 10000,
    });
  });

  it("takes a refund off expenses instead of adding it to income", () => {
    add("Shopping", -5000);
    add("Shopping", 2000);
    expect(getSummary(db).totals).toMatchObject({ incomePaise: 0, expensePaise: 3000 });
  });

  it("counts a corrected row by the user's category", () => {
    const id = add("Shopping", -5000);
    db.prepare("INSERT INTO category_overrides VALUES (?, 'Transfers', '2026-01-11', 1)").run(id);
    expect(getSummary(db).totals.expensePaise).toBe(0);
  });

  it("splits the totals by month", () => {
    add("Rent", -100, "2026-01-31");
    add("Rent", -200, "2026-02-01");
    expect(getSummary(db).months.map((m) => [m.month, m.expensePaise])).toEqual([
      ["2026-01", 100],
      ["2026-02", 200],
    ]);
  });

  it("returns zeros for an empty database", () => {
    expect(getSummary(db)).toEqual({
      totals: { incomePaise: 0, expensePaise: 0, investmentPaise: 0 },
      counts: { income: 0, expense: 0, investment: 0 },
      months: [],
      categories: [],
    });
  });

  it("counts the transactions behind each total", () => {
    add("Income", 100);
    add("Rent", -50);
    add("Shopping", 20);
    add("Transfers", -10);
    expect(getSummary(db).counts).toEqual({ income: 1, expense: 2, investment: 0 });
  });

  it("lists expenses by category, biggest first, without income or transfers", () => {
    add("Groceries", -1000);
    add("Rent", -30000);
    add("Groceries", -500);
    add("Income", 100000);
    add("Transfers", -20000);
    expect(getSummary(db).categories).toEqual([
      { category: "Rent", expensePaise: 30000 },
      { category: "Groceries", expensePaise: 1500 },
    ]);
  });

  it("includes the first and the last day of the period", () => {
    add("Rent", -1, "2026-01-31");
    add("Rent", -20, "2026-02-01");
    add("Rent", -300, "2026-02-28");
    add("Rent", -4000, "2026-03-01");
    const summary = getSummary(db, { from: "2026-02-01", to: "2026-02-28" });
    expect(summary.totals.expensePaise).toBe(320);
    expect(summary.months.map((m) => m.month)).toEqual(["2026-02"]);
    expect(summary.categories).toEqual([{ category: "Rent", expensePaise: 320 }]);
    expect(getSummary(db, { from: "2026-02-28" }).totals.expensePaise).toBe(4300);
    expect(getSummary(db, { to: "2026-02-01" }).totals.expensePaise).toBe(21);
  });
});
