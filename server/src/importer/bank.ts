import { parse } from "csv-parse/sync";
import type { ParseResult } from "./types.ts";

type BankRow = Record<
  "Txn Date" | "Value Date" | "Description" | "Ref No" | "Debit" | "Credit" | "Balance",
  string
>;

/** "1,360.90" -> 136090. Works on the digits, so no floating point is involved. */
export function rupeesToPaise(text: string): number | null {
  const match = /^(\d+)\.(\d{2})$/.exec(text.replaceAll(",", ""));
  return match ? Number(match[1]! + match[2]!) : null;
}

/** "14/12/2025" -> "2025-12-14". Returns null for dates that do not exist. */
export function toIsoDate(text: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) return null;
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  const date = new Date(`${iso}T00:00:00Z`);
  // JavaScript rolls 31 Feb over to 3 March, so check that the date survived.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : null;
}

export function parseBank(csv: string): ParseResult {
  const rows = parse(csv, { columns: true, bom: true, skip_empty_lines: true }) as BankRow[];
  const result: ParseResult = { transactions: [], skipped: [] };

  rows.forEach((row, index) => {
    const skip = (reason: string) =>
      result.skipped.push({ source: "bank", row: `line ${index + 2}`, reason });

    if (row.Description === "TOTAL") return skip("TOTAL row, not a transaction");

    const date = toIsoDate(row["Txn Date"]);
    if (!date) return skip(`invalid date "${row["Txn Date"]}"`);

    // Exactly one of the two columns is filled in on a clean row.
    const isDebit = row.Debit !== "";
    const amount = rupeesToPaise(isDebit ? row.Debit : row.Credit);
    if (amount === null || (isDebit && row.Credit !== "")) {
      return skip(`unreadable amount: debit "${row.Debit}", credit "${row.Credit}"`);
    }

    result.transactions.push({
      source: "bank",
      sourceId: row["Ref No"],
      date,
      description: row.Description,
      amountPaise: isDebit ? -amount : amount,
    });
  });

  return result;
}
