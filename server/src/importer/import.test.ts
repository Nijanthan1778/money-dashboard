import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "../db.ts";
import { rupeesToPaise } from "./bank.ts";
import { getSummary } from "../summary.ts";
import { importFiles } from "./index.ts";

const dataDir = fileURLToPath(new URL("../../../data", import.meta.url));

let db: Db;
beforeEach(() => {
  db = openDb(":memory:");
});

const allRows = () => db.prepare("SELECT * FROM transactions ORDER BY id").all();

// These tests load the two real files into an empty in-memory database.
describe("importing the real files", () => {
  it("stores every transaction once", () => {
    const result = importFiles(db, dataDir);
    expect(result).toMatchObject({ inserted: 804, repaired: 2, duplicates: 3 });
    expect(result.skipped.map((s) => s.reason)).toEqual(["TOTAL row, not a transaction"]);
    expect(
      db.prepare("SELECT source, COUNT(*) AS n FROM transactions GROUP BY source").all(),
    ).toEqual([
      { source: "bank", n: 484 },
      { source: "card", n: 320 },
    ]);
  });

  it("matches the bank's own TOTAL row to the paisa", () => {
    importFiles(db, dataDir);
    const lastLine = readFileSync(`${dataDir}/bank-account.csv`, "utf8").trim().split("\n").at(-1)!;
    const [debit, credit] = [...lastLine.matchAll(/"([^"]+)"/g)].map((m) => rupeesToPaise(m[1]!));
    expect(debit).toBeGreaterThan(0);
    expect(
      db
        .prepare(
          `SELECT SUM(MAX(-amount_paise, 0)) AS debit, SUM(MAX(amount_paise, 0)) AS credit
           FROM transactions WHERE source = 'bank'`,
        )
        .get(),
    ).toEqual({ debit, credit });
  });

  it("repairs the two broken rows and says so", () => {
    importFiles(db, dataDir);
    expect(
      db
        .prepare(
          `SELECT source_id, date, amount_paise FROM transactions
           WHERE repair_note IS NOT NULL ORDER BY date`,
        )
        .all(),
    ).toEqual([
      { source_id: "520102325", date: "2026-03-01", amount_paise: -50000 },
      { source_id: "520106056", date: "2026-07-03", amount_paise: -9500 },
    ]);
  });

  it("gives each shop one name across both files", () => {
    importFiles(db, dataDir);
    const names = db
      .prepare("SELECT DISTINCT merchant FROM transactions WHERE merchant IS NOT NULL")
      .pluck()
      .all() as string[];
    const spellings = names.map((name) => name.toUpperCase().replaceAll(" ", ""));
    expect(new Set(spellings).size).toBe(names.length);
    expect(names.filter((name) => /fresh/i.test(name))).toEqual(["Fresh Mart"]);
  });

  it("adds names and categories to rows that were stored before the rules existed", () => {
    importFiles(db, dataDir);
    const before = allRows();
    db.prepare("UPDATE transactions SET merchant = NULL, auto_category = 'Other'").run();
    importFiles(db, dataDir);
    expect(allRows()).toEqual(before);
  });

  it("gives the income, expenses and investments of the whole year", () => {
    importFiles(db, dataDir);
    expect(getSummary(db).totals).toEqual({
      incomePaise: 111797900,
      expensePaise: 108555335,
      investmentPaise: 12000000,
    });
  });

  it("puts every card bill payment in Transfers, on both sides", () => {
    importFiles(db, dataDir);
    const paid = db
      .prepare(
        `SELECT source, COUNT(*) AS n, ABS(SUM(amount_paise)) AS paise FROM transactions
         WHERE auto_category = 'Transfers' AND description NOT LIKE 'TRF %' GROUP BY source`,
      )
      .all();
    expect(paid).toEqual([
      { source: "bank", n: 12, paise: 43001465 },
      { source: "card", n: 12, paise: 43001465 },
    ]);
  });

  it("changes nothing when the files are loaded a second time", () => {
    importFiles(db, dataDir);
    const before = allRows();
    expect(importFiles(db, dataDir)).toMatchObject({ inserted: 0, repaired: 0 });
    expect(allRows()).toEqual(before);
  });
});

describe("importing rows with a repeated or missing Ref No", () => {
  const SALARY = '01/12/2025,01/12/2025,SALARY,100,,"1,000.00","1,000.00"';

  function importBankRows(...rows: string[]) {
    const dir = mkdtempSync(join(tmpdir(), "money-dashboard-"));
    try {
      const header = "Txn Date,Value Date,Description,Ref No,Debit,Credit,Balance";
      writeFileSync(join(dir, "bank-account.csv"), [header, ...rows].join("\n"));
      writeFileSync(join(dir, "credit-card.json"), '{"transactions": []}');
      return importFiles(db, dir);
    } finally {
      rmSync(dir, { recursive: true });
    }
  }

  it("ignores an identical row", () => {
    expect(importBankRows(SALARY, SALARY)).toMatchObject({
      inserted: 1,
      duplicates: 1,
      skipped: [],
    });
  });

  it("reports a different transaction that uses the same Ref No", () => {
    const result = importBankRows(SALARY, "02/12/2025,02/12/2025,SHOP,100,50.00,,950.00");
    expect(result).toMatchObject({ inserted: 1, duplicates: 0 });
    expect(result.skipped).toHaveLength(1);
    expect(result.skipped[0]!.row).toContain("SHOP");
  });

  it("reports rows without a Ref No", () => {
    const result = importBankRows(SALARY, "02/12/2025,02/12/2025,SHOP,,50.00,,950.00");
    expect(result).toMatchObject({ inserted: 1, duplicates: 0 });
    expect(result.skipped).toHaveLength(1);
  });
});
