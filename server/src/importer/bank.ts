import { parse } from "csv-parse/sync";
import { isRealDate } from "./dates.ts";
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
  return isRealDate(iso) ? iso : null;
}

/** The signed amount written on the row, or null if it is missing or unreadable. */
function writtenAmount(row: BankRow): number | null {
  // Exactly one of the two columns is filled in on a clean row.
  if (row.Debit !== "" && row.Credit !== "") return null;
  if (row.Debit !== "") {
    const debit = rupeesToPaise(row.Debit);
    return debit === null ? null : -debit;
  }
  return rupeesToPaise(row.Credit);
}

export function parseBank(csv: string): ParseResult {
  // A row with missing or extra columns must not stop the import, so the columns are counted below.
  const [header = [], ...rows] = parse(csv, {
    bom: true,
    skip_empty_lines: true,
    relax_column_count: true,
  }) as string[][];
  const result: ParseResult = { transactions: [], skipped: [] };
  let previousBalance: number | null = null;

  rows.forEach((cells, index) => {
    const skip = (reason: string) =>
      result.skipped.push({ source: "bank", row: `line ${index + 2}`, reason });

    if (cells.length !== header.length) {
      previousBalance = null; // unknown here, so the next row cannot be worked out from it
      return skip(`it has ${cells.length} columns, not ${header.length}`);
    }
    const row = Object.fromEntries(header.map((name, i) => [name, cells[i]])) as BankRow;
    if (row.Description === "TOTAL") return skip("TOTAL row, not a transaction");

    const balance = rupeesToPaise(row.Balance);
    const balanceBefore = previousBalance;
    previousBalance = balance;
    const repairs: string[] = [];

    let date = toIsoDate(row["Txn Date"]);
    if (!date) {
      date = toIsoDate(row["Value Date"]);
      if (!date) return skip(`invalid dates "${row["Txn Date"]}" and "${row["Value Date"]}"`);
      repairs.push(`Date "${row["Txn Date"]}" does not exist, used the value date`);
    }

    let amountPaise = writtenAmount(row);
    if (amountPaise === null) {
      // The file is oldest first, so the change in balance is the amount.
      if (balance === null || balanceBefore === null) {
        return skip(`unreadable amount: debit "${row.Debit}", credit "${row.Credit}"`);
      }
      const change = balance - balanceBefore;
      const debitOnly = row.Debit !== "" && row.Credit === "";
      const creditOnly = row.Credit !== "" && row.Debit === "";
      // Trust the balance only if it moved the way the filled column says it should.
      if (!(debitOnly && change < 0) && !(creditOnly && change > 0)) {
        return skip(`amount columns do not match the balance: debit "${row.Debit}", credit "${row.Credit}"`);
      }
      amountPaise = change;
      repairs.push(`Amount "${row.Debit || row.Credit}" is unreadable, worked out from the balance`);
    }

    result.transactions.push({
      source: "bank",
      sourceId: row["Ref No"],
      date,
      description: row.Description,
      amountPaise,
      cardLabel: null,
      repairNote: repairs.join("; ") || null,
    });
  });

  return result;
}
