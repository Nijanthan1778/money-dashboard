import { describe, expect, it } from "vitest";
import { categorise } from "./categorise.ts";
import { createMerchantNamer } from "./merchants.ts";

const bank = (description: string, merchant: string | null = null) =>
  categorise({ source: "bank", description, merchant, cardLabel: null });
const card = (merchant: string | null, cardLabel: string | null) =>
  categorise({ source: "card", description: "", merchant, cardLabel });

describe("categorise", () => {
  it("does not treat moving your own money as income or spending", () => {
    expect(bank("BILLPAY DR-MTB CREDIT CARD XX7788")).toBe("Transfers");
    expect(bank("TRF TO OWN A/C XX5521")).toBe("Transfers");
    expect(bank("TRF FROM OWN A/C XX5521")).toBe("Transfers");
    expect(card(null, "PAYMENT")).toBe("Transfers");
    expect(bank("ACH D- INDEXGROW MUTUAL FUND-SIP-00998877")).toBe("Investments");
  });

  it("gives a refund or a failed payment the category of its shop", () => {
    expect(bank("REV-UPI/979874302164/QUICKCAB/PAYMENT FAILED", "QuickCab")).toBe("Transport");
    expect(bank("UPI/CR/974751515625/BOOK HOUSE/yespay/NA", "Book House")).toBe("Shopping");
  });

  it("knows a shop in any spelling, so the order of the rows does not matter", () => {
    const merchantName = createMerchantNamer([]);
    const names = ["TEAPOINT", "TEA POINT"].map((written) => merchantName("card", written));
    expect(names.map((name) => card(name, null))).toEqual(["Eating out", "Eating out"]);
  });

  it("prefers our own rule to the card company's label", () => {
    expect(card("Streamflix", "ENTERTAINMENT")).toBe("Subscriptions");
  });

  it("uses the card label for a shop it does not know", () => {
    expect(card("New Bistro", "FOOD_AND_DRINK")).toBe("Eating out");
  });

  it("falls back to Other", () => {
    expect(card("New Shop", null)).toBe("Other");
    expect(bank("POS 459100XXXXXX1234 NEW SHOP", "New Shop")).toBe("Other");
  });
});
