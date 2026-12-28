import type { CategoryName } from "./categories.ts";
import type { Db } from "./db.ts";

export type CategoryChoice = { id: number; category: CategoryName; isCorrected: boolean };

/**
 * Saves the category the user chose. Our own guess in transactions.auto_category
 * stays as it is, so an import can never overwrite the user's choice.
 * Returns null if the transaction does not exist.
 */
export function correctCategory(db: Db, id: number, category: CategoryName): CategoryChoice | null {
  const guess = db.prepare("SELECT auto_category FROM transactions WHERE id = ?").pluck().get(id);
  if (guess === undefined) return null;

  if (category === guess) {
    // Choosing our own guess again undoes the correction. The row is kept, but switched off.
    db.prepare(
      `UPDATE category_overrides SET is_active = 0, updated_at = ?
       WHERE transaction_id = ? AND is_active = 1`,
    ).run(new Date().toISOString(), id);
    return { id, category, isCorrected: false };
  }

  db.prepare(
    `INSERT INTO category_overrides (transaction_id, category, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (transaction_id) DO UPDATE
       SET category = excluded.category, updated_at = excluded.updated_at, is_active = 1`,
  ).run(id, category, new Date().toISOString());
  return { id, category, isCorrected: true };
}
