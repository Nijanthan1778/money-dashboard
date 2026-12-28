import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "../db.ts";
import { rupeesToPaise } from "./bank.ts";
import { importFiles } from "./index.ts";

// These tests load the two real files into an empty in-memory database.
const dataDir = fileURLToPath(new URL("../../../data", import.meta.url));

let db: Db;
beforeEach(() => {
  db = openDb(":memory:");
});

const allRows = () => db.prepare("SELECT * FROM transactions ORDER BY id").all();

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

  it("changes nothing when the files are loaded a second time", () => {
    importFiles(db, dataDir);
    const before = allRows();
    expect(importFiles(db, dataDir)).toMatchObject({ inserted: 0, repaired: 0 });
    expect(allRows()).toEqual(before);
  });
});
