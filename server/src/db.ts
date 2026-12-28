import Database from "better-sqlite3";
import { CATEGORIES } from "./categories.ts";

export type Db = Database.Database;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS categories (
  name TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('income', 'expense', 'transfer', 'investment'))
) STRICT;

CREATE TABLE IF NOT EXISTS imports (
  id          INTEGER PRIMARY KEY,
  finished_at TEXT NOT NULL,
  inserted    INTEGER NOT NULL,
  skipped     INTEGER NOT NULL,
  repaired    INTEGER NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS transactions (
  id            INTEGER PRIMARY KEY,
  source        TEXT NOT NULL CHECK (source IN ('bank', 'card')),
  source_id     TEXT NOT NULL,
  date          TEXT NOT NULL CHECK (date IS date(date)), -- real YYYY-MM-DD only
  description   TEXT NOT NULL,
  merchant      TEXT,
  amount_paise  INTEGER NOT NULL, -- money in is positive, money out is negative
  auto_category TEXT NOT NULL REFERENCES categories (name),
  repair_note   TEXT,
  import_id     INTEGER NOT NULL REFERENCES imports (id),
  UNIQUE (source, source_id)      -- loading a file twice cannot add a row twice
) STRICT;

CREATE INDEX IF NOT EXISTS transactions_date ON transactions (date);

CREATE TABLE IF NOT EXISTS category_overrides (
  transaction_id INTEGER PRIMARY KEY REFERENCES transactions (id),
  category       TEXT NOT NULL REFERENCES categories (name),
  updated_at     TEXT NOT NULL,
  is_active      INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)) -- 0 = undone by the user
) STRICT;

-- Every total reads from here, so the user's correction always wins over our guess.
DROP VIEW IF EXISTS categorised_transactions;
CREATE VIEW categorised_transactions AS
SELECT t.*, c.name AS category, c.kind, o.category IS NOT NULL AS is_corrected
FROM transactions t
LEFT JOIN category_overrides o ON o.transaction_id = t.id AND o.is_active = 1
JOIN categories c ON c.name = COALESCE(o.category, t.auto_category);
`;

/** CREATE TABLE IF NOT EXISTS does not change a table made before is_active was added. */
function addIsActiveColumn(db: Db) {
  const columns = db.prepare("SELECT name FROM pragma_table_info('category_overrides')").pluck().all();
  if (columns.length > 0 && !columns.includes("is_active")) {
    db.exec(
      `ALTER TABLE category_overrides
       ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))`,
    );
  }
}

export function openDb(path: string): Db {
  const db = new Database(path);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  addIsActiveColumn(db);
  db.exec(SCHEMA);

  const addCategory = db.prepare(
    `INSERT INTO categories (name, kind) VALUES (@name, @kind)
     ON CONFLICT (name) DO UPDATE SET kind = excluded.kind`,
  );
  db.transaction(() => CATEGORIES.forEach((c) => addCategory.run(c)))();
  return db;
}
