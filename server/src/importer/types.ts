// The one shape both files are converted to before anything is stored.
export type ParsedTransaction = {
  source: "bank" | "card";
  sourceId: string;
  date: string; // YYYY-MM-DD
  description: string;
  amountPaise: number; // money in is positive, money out is negative
  cardLabel: string | null; // the card company's label, or PAYMENT or FEE
  repairNote: string | null; // what was wrong in the file and how it was fixed
};

export type SkippedRow = { source: "bank" | "card"; row: string; reason: string };

export type ParseResult = { transactions: ParsedTransaction[]; skipped: SkippedRow[] };
