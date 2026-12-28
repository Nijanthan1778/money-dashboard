import { CATEGORIES, type CategoryName } from "./categories.ts";
import type { Db } from "./db.ts";
import { FILTER_SQL, filterParams, filterSchema, type Filters } from "./filters.ts";

const DEFAULT_PAGE_SIZE = 50;
/** The user can choose any size up to this, so one request cannot ask for everything. */
const MAX_PAGE_SIZE = 1000;

export type ListQuery = Filters & {
  category?: CategoryName;
  search?: string;
  page?: number;
  pageSize?: number;
};

export type TransactionRow = {
  id: number;
  date: string;
  description: string;
  merchant: string | null;
  account: "bank" | "card";
  category: CategoryName;
  isCorrected: boolean;
  amountPaise: number;
  repairNote: string | null;
};

export type TransactionPage = {
  rows: TransactionRow[];
  total: number;
  page: number;
  pageSize: number;
};

export const listSchema = {
  type: "object",
  properties: {
    ...filterSchema.properties,
    category: { enum: CATEGORIES.map((c) => c.name) },
    search: { type: "string", maxLength: 100 },
    page: { type: "integer", minimum: 1, maximum: 1_000_000 },
    pageSize: { type: "integer", minimum: 1, maximum: MAX_PAGE_SIZE },
  },
};

const WHERE = `
  WHERE ${FILTER_SQL}
  AND (@category IS NULL OR category = @category)
  AND (@search IS NULL OR description LIKE @search ESCAPE '\\' OR merchant LIKE @search ESCAPE '\\')`;

/** In LIKE, % and _ match anything. The user means the characters themselves. */
function likePattern(search = ""): string | null {
  const text = search.trim();
  return text ? `%${text.replace(/[\\%_]/g, "\\$&")}%` : null;
}

export function listTransactions(db: Db, query: ListQuery): TransactionPage {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  const params = {
    ...filterParams(query),
    category: query.category ?? null,
    search: likePattern(query.search),
  };

  const total = db
    .prepare(`SELECT COUNT(*) FROM categorised_transactions ${WHERE}`)
    .pluck()
    .get(params) as number;

  // The id decides the order within a day, so no row is repeated or lost between pages.
  const rows = db
    .prepare(
      `SELECT id, date, description, merchant, source AS account, category,
              is_corrected AS isCorrected, amount_paise AS amountPaise, repair_note AS repairNote
       FROM categorised_transactions ${WHERE}
       ORDER BY date DESC, id DESC
       LIMIT @limit OFFSET @offset`,
    )
    .all({ ...params, limit: pageSize, offset: (page - 1) * pageSize }) as TransactionRow[];

  return {
    // SQLite has no true or false, only 1 and 0.
    rows: rows.map((row) => ({ ...row, isCorrected: Boolean(row.isCorrected) })),
    total,
    page,
    pageSize,
  };
}
