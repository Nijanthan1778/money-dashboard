import { readFileSync } from "node:fs";
import { join } from "node:path";
import { categorise } from "../categorise.ts";
import type { Db } from "../db.ts";
import { createMerchantNamer } from "../merchants.ts";
import { parseBank } from "./bank.ts";
import { parseCard } from "./card.ts";
import type { SkippedRow } from "./types.ts";

export type ImportSummary = {
  finishedAt: string;
  inserted: number;
  repaired: number; // how many of the inserted rows had to be fixed
  duplicates: number;
  skipped: SkippedRow[];
};

/** Loads both files. Everything happens in one transaction: all of it, or none. */
export function importFiles(db: Db, dataDir: string): ImportSummary {
  const bank = parseBank(readFileSync(join(dataDir, "bank-account.csv"), "utf8"));
  const card = parseCard(readFileSync(join(dataDir, "credit-card.json"), "utf8"));
  const transactions = [...bank.transactions, ...card.transactions];
  const skipped = [...bank.skipped, ...card.skipped];

  const startImport = db.prepare(
    "INSERT INTO imports (finished_at, inserted, skipped, repaired) VALUES (?, 0, 0, 0)",
  );
  // Only a repeated (source, source_id) is ignored. Any other problem still fails loudly.
  const insert = db.prepare(
    `INSERT INTO transactions
       (source, source_id, date, description, merchant, amount_paise, auto_category, repair_note, import_id)
     VALUES (@source, @sourceId, @date, @description, @merchant, @amountPaise, @category, @repairNote, @importId)
     ON CONFLICT (source, source_id) DO NOTHING`,
  );
  const findStored = db.prepare(
    `SELECT date, description, amount_paise AS amountPaise
     FROM transactions WHERE source = ? AND source_id = ?`,
  );
  // These two come from our own rules, so a better rule must reach stored rows too.
  // The user's corrections live in category_overrides and are never touched here.
  const refreshDerived = db.prepare(
    `UPDATE transactions SET merchant = @merchant, auto_category = @category
     WHERE source = @source AND source_id = @sourceId`,
  );
  const storedMerchants = db
    .prepare(
      `SELECT merchant FROM transactions WHERE merchant IS NOT NULL
       GROUP BY merchant ORDER BY MIN(id)`,
    )
    .pluck();
  const finishImport = db.prepare(
    "UPDATE imports SET inserted = ?, skipped = ?, repaired = ? WHERE id = ?",
  );

  return db.transaction(() => {
    const finishedAt = new Date().toISOString();
    const importId = startImport.run(finishedAt).lastInsertRowid;
    const merchantName = createMerchantNamer(storedMerchants.all() as string[]);
    let inserted = 0;
    let repaired = 0;
    let duplicates = 0;
    for (const t of transactions) {
      const notStored = (reason: string) =>
        skipped.push({ source: t.source, row: `"${t.description}" on ${t.date}`, reason });

      if (!t.sourceId) {
        notStored("it has no ID");
        continue;
      }
      const merchant = merchantName(t.source, t.description);
      const category = categorise({ ...t, merchant });
      const { changes } = insert.run({ ...t, merchant, category, importId });
      inserted += changes;
      if (t.repairNote) repaired += changes;
      if (changes === 1) continue;

      // The ID is already stored. It is only a duplicate if the rest matches too.
      const stored = findStored.get(t.source, t.sourceId) as typeof t;
      const isDuplicate =
        stored.date === t.date &&
        stored.description === t.description &&
        stored.amountPaise === t.amountPaise;
      if (!isDuplicate) {
        notStored(`ID ${t.sourceId} already belongs to a different transaction`);
        continue;
      }
      duplicates++;
      refreshDerived.run({ source: t.source, sourceId: t.sourceId, merchant, category });
    }
    finishImport.run(inserted, duplicates + skipped.length, repaired, importId);
    return { finishedAt, inserted, repaired, duplicates, skipped };
  })();
}

/** When the files were last loaded, or null if that never happened. */
export function lastImport(db: Db): { finishedAt: string | null } {
  const finishedAt = db
    .prepare("SELECT finished_at FROM imports ORDER BY id DESC LIMIT 1")
    .pluck()
    .get() as string | undefined;
  return { finishedAt: finishedAt ?? null };
}
