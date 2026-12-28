import type { ParseResult } from "./types.ts";

type CardFile = {
  transactions: Array<{
    id: string;
    posted_at: string;
    merchant: string;
    amount_minor: number;
    type: "charge" | "refund" | "payment" | "fee";
    label: string | null;
  }>;
};

export function parseCard(json: string): ParseResult {
  const file = JSON.parse(json) as CardFile;
  return {
    skipped: [],
    transactions: file.transactions.map((t) => ({
      source: "card",
      sourceId: t.id,
      // Every timestamp is already in Indian time (+05:30), so the first ten
      // characters are the local date. Converting to UTC could change the day.
      date: t.posted_at.slice(0, 10),
      description: t.merchant,
      // The card file counts what is owed: a charge is positive. We store the
      // opposite, so money out is negative in both sources.
      amountPaise: -t.amount_minor,
      repairNote: null,
    })),
  };
}
