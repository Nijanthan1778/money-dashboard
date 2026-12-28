import { describe, expect, it } from "vitest";
import { parseBank, rupeesToPaise, toIsoDate } from "./bank.ts";

const HEADER = "Txn Date,Value Date,Description,Ref No,Debit,Credit,Balance";
const parseRows = (...rows: string[]) => parseBank([HEADER, ...rows].join("\n"));

describe("rupeesToPaise", () => {
  it("reads amounts with and without thousands separators", () => {
    expect(rupeesToPaise("1,360.90")).toBe(136090);
    expect(rupeesToPaise("80.00")).toBe(8000);
  });

  it("refuses text that is not an amount", () => {
    expect(rupeesToPaise("--")).toBeNull();
    expect(rupeesToPaise("")).toBeNull();
  });
});

describe("toIsoDate", () => {
  it("reads the day first", () => {
    expect(toIsoDate("03/12/2025")).toBe("2025-12-03");
  });

  it("refuses a date that does not exist", () => {
    expect(toIsoDate("31/02/2026")).toBeNull();
  });
});

describe("parseBank", () => {
  it("stores debits as negative and credits as positive", () => {
    const { transactions } = parseRows(
      "01/12/2025,01/12/2025,SALARY,1,,\"1,000.00\",\"1,000.00\"",
      "02/12/2025,02/12/2025,SHOP,2,250.50,,749.50",
    );
    expect(transactions.map((t) => t.amountPaise)).toEqual([100000, -25050]);
  });

  it("uses the value date when the transaction date does not exist", () => {
    const [t] = parseRows("31/02/2026,01/03/2026,METRO,1,500.00,,100.00").transactions;
    expect(t).toMatchObject({ date: "2026-03-01", amountPaise: -50000 });
    expect(t!.repairNote).toContain("31/02/2026");
  });

  it("works out an unreadable amount from the balance, in either direction", () => {
    const { transactions } = parseRows(
      "01/12/2025,01/12/2025,FIRST,1,10.00,,500.00",
      "02/12/2025,02/12/2025,OUT,2,--,,405.00",
      "03/12/2025,03/12/2025,IN,3,,--,425.00",
    );
    expect(transactions.map((t) => t.amountPaise)).toEqual([-1000, -9500, 2000]);
    expect(transactions.map((t) => t.repairNote !== null)).toEqual([false, true, true]);
  });

  it.each([
    ["debit, but the balance went up", "--,,600.00"],
    ["credit, but the balance went down", ",--,405.00"],
    ["no amount in either column", ",,405.00"],
  ])("does not guess when the row contradicts itself: %s", (_case, amounts) => {
    const { transactions, skipped } = parseRows(
      "01/12/2025,01/12/2025,FIRST,1,10.00,,500.00",
      `02/12/2025,02/12/2025,BAD,2,${amounts}`,
    );
    expect(transactions.map((t) => t.description)).toEqual(["FIRST"]);
    expect(skipped).toHaveLength(1);
  });

  it.each(["02/12/2025,02/12/2025,SHORT", "02/12/2025,02/12/2025,LONG,2,5.00,,495.00,extra"])(
    "skips a row with the wrong number of columns: %s",
    (bad) => {
      const { transactions, skipped } = parseRows(
        "01/12/2025,01/12/2025,FIRST,1,10.00,,500.00",
        bad,
        "03/12/2025,03/12/2025,UNREADABLE,3,--,,400.00", // the balance before it is not known
        "04/12/2025,04/12/2025,LAST,4,10.00,,390.00",
      );
      expect(transactions.map((t) => t.description)).toEqual(["FIRST", "LAST"]);
      expect(skipped.map((s) => s.row)).toEqual(["line 3", "line 4"]);
    },
  );

  it("skips and reports a row it cannot repair", () => {
    const { transactions, skipped } = parseRows("01/12/2025,01/12/2025,FIRST,1,--,,500.00");
    expect(transactions).toEqual([]);
    expect(skipped).toHaveLength(1);
  });
});
