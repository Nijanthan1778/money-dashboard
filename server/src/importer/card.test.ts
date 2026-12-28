import { describe, expect, it } from "vitest";
import { parseCard } from "./card.ts";

const entry = (changes: object) => ({
  id: "ctx_1",
  posted_at: "2026-05-04T10:00:00+05:30",
  merchant: "GREEN BOWL",
  amount_minor: 54500,
  type: "charge",
  label: null,
  ...changes,
});
const parseEntries = (...entries: (object | null)[]) => parseCard(JSON.stringify({ transactions: entries }));

describe("parseCard", () => {
  it("stores a charge as money out and a refund as money in", () => {
    const { transactions } = parseEntries(
      entry({}),
      entry({ id: "ctx_2", type: "refund", amount_minor: -2000 }),
    );
    expect(transactions.map((t) => t.amountPaise)).toEqual([-54500, 2000]);
  });

  it("keeps the Indian date of a payment made just after midnight", () => {
    const [t] = parseEntries(entry({ posted_at: "2026-05-04T00:30:00+05:30" })).transactions;
    expect(t!.date).toBe("2026-05-04");
  });

  it.each([null, 10.5, "54500"])("skips and reports the amount %j", (amount_minor) => {
    const { transactions, skipped } = parseEntries(
      entry({ id: "bad", amount_minor }),
      entry({ id: "good" }),
    );
    expect(transactions.map((t) => t.sourceId)).toEqual(["good"]);
    expect(skipped.map((s) => s.row)).toEqual(["bad"]);
  });

  it.each([
    ["no merchant", entry({ id: "bad", merchant: null })],
    ["an empty merchant", entry({ id: "bad", merchant: " " })],
    ["nothing in it", null],
  ])("skips and reports an entry with %s", (_case, bad) => {
    const { transactions, skipped } = parseEntries(bad, entry({ id: "good" }));
    expect(transactions.map((t) => t.sourceId)).toEqual(["good"]);
    expect(skipped).toHaveLength(1);
  });

  it.each([null, "", 5, "2026-11-31T10:00:00+05:30"])("skips and reports the date %j", (posted_at) => {
    const { transactions, skipped } = parseEntries(
      entry({ id: "bad", posted_at }),
      entry({ id: "good" }),
    );
    expect(transactions.map((t) => t.sourceId)).toEqual(["good"]);
    expect(skipped.map((s) => s.row)).toEqual(["bad"]);
  });
});
