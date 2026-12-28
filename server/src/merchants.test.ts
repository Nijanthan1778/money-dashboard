import { describe, expect, it } from "vitest";
import { createMerchantNamer } from "./merchants.ts";

describe("createMerchantNamer", () => {
  const merchantName = createMerchantNamer([]);
  const pos = (name: string) => `POS 459100XXXXXX1234 ${name}`;

  it.each([
    ["UPI/DR/796892614415/FRESH MART/mtbpay/groceries", "Fresh Mart"],
    ["REV-UPI/979874302164/QUICKCAB/PAYMENT FAILED", "QuickCab"],
    ["UPI-TEA POINT-teapoint@okbank-308160728619", "Tea Point"],
    ["POS 459100XXXXXX1234 DAILY BASKET", "Daily Basket"],
    ["NEFT CR-EXAMPLE SOFTWARE PVT LTD-SALARY DEC 2025-N522798622", "Example Software Pvt Ltd"],
    ["IMPS-938629908110-R LANDLORD-RENT DEC 2025", "R Landlord"],
    ["ACH D- INDEXGROW MUTUAL FUND-SIP-00998877", "Indexgrow Mutual Fund"],
  ])("finds the name in %s", (description, name) => {
    expect(merchantName("bank", description)).toBe(name);
  });

  it("leaves transfers, cash, fees and interest without a merchant", () => {
    for (const description of [
      "BILLPAY DR-MTB CREDIT CARD XX7788",
      "TRF TO OWN A/C XX5521",
      "ATM WDL 007731 LAKE VIEW",
      "INTEREST CREDIT",
      "SMS ALERT CHARGES INCL GST",
    ]) {
      expect(merchantName("bank", description)).toBeNull();
    }
    expect(merchantName("card", "PAYMENT RECEIVED - THANK YOU")).toBeNull();
  });

  it("removes order numbers from card entries", () => {
    expect(merchantName("card", "HOMEKART ONLINE *33325")).toBe("Homekart Online");
  });

  it("groups spellings of a shop it has never seen before", () => {
    const nameOf = createMerchantNamer([]);
    const spellings = ["BIG BAZAAR", "BIGBAZAAR", "Big-Bazaar", "BIG BAZAAR STORE 7", "BIGBAZAAR 044"];
    expect(spellings.map((s) => nameOf("bank", pos(s)))).toEqual(spellings.map(() => "Big Bazaar"));
  });

  it("uses the names stored by an earlier import", () => {
    expect(createMerchantNamer(["Big Bazaar"])("card", "BIGBAZAAR")).toBe("Big Bazaar");
  });

  it("does not guess when the letters differ", () => {
    const nameOf = createMerchantNamer(["City Power", "Fuel Station 21"]);
    expect(nameOf("bank", pos("CITY TOWER"))).toBe("City Tower");
    expect(nameOf("bank", pos("FUEL STATION 22"))).toBe("Fuel Station 22");
  });
});
