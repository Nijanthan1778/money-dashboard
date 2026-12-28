import { isRealDate } from "./dates.ts";
import type { ParseResult } from "./types.ts";

type CardFile = {
  transactions: Array<null | {
    id: string;
    posted_at: string | null;
    merchant: string | null;
    amount_minor: number | null;
    type: "charge" | "refund" | "payment" | "fee";
    label: string | null;
  }>;
};

export function parseCard(json: string): ParseResult {
  const file = JSON.parse(json) as CardFile;
  const result: ParseResult = { transactions: [], skipped: [] };

  file.transactions.forEach((t, index) => {
    const skip = (reason: string) =>
      result.skipped.push({ source: "card", row: t?.id ?? `entry ${index + 1}`, reason });

    if (!t) return skip("the entry is empty");
    if (typeof t.merchant !== "string" || t.merchant.trim() === "") return skip("it has no merchant");

    // This file has no balance to work a missing amount out from, so report it.
    if (t.amount_minor === null || !Number.isInteger(t.amount_minor)) {
      return skip(`amount is not a whole number: ${t.amount_minor}`);
    }

    // Every timestamp is already in Indian time (+05:30), so the first ten
    // characters are the local date. Converting to UTC could change the day.
    const date = String(t.posted_at).slice(0, 10);
    if (!isRealDate(date)) return skip(`invalid date "${t.posted_at}"`);

    result.transactions.push({
      source: "card",
      sourceId: t.id,
      date,
      description: t.merchant,
      // The card file counts what is owed: a charge is positive. We store the
      // opposite, so money out is negative in both sources.
      amountPaise: -t.amount_minor,
      // Payments and fees have no label in the file, but their type says what they are.
      cardLabel: t.type === "payment" ? "PAYMENT" : t.type === "fee" ? "FEE" : t.label,
      repairNote: null,
    });
  });

  return result;
}
