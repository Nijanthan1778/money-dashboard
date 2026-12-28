// Where the name sits in each kind of bank description.
const BANK_FORMATS = [
  /^UPI\/(?:DR|CR)\/\d+\/([^/]+)\//, // UPI/DR/796892614415/FRESH MART/mtbpay/groceries
  /^REV-UPI\/\d+\/([^/]+)\//, //        REV-UPI/979874302164/QUICKCAB/PAYMENT FAILED
  /^UPI-(.+)-[^-@]+@[^-]+-\d+$/, //     UPI-TEA POINT-teapoint@okbank-308160728619
  /^POS \S+ (.+)$/, //                  POS 459100XXXXXX1234 DAILY BASKET
  /^NEFT CR-(.+?)-/, //                 NEFT CR-EXAMPLE SOFTWARE PVT LTD-SALARY DEC 2025-N52...
  /^IMPS-\d+-(.+?)-/, //                IMPS-938629908110-R LANDLORD-RENT DEC 2025
  /^ACH D- (.+?)-/, //                  ACH D- INDEXGROW MUTUAL FUND-SIP-00998877
];

// Card entries that are not a shop or a person.
const CARD_NOT_A_MERCHANT = ["PAYMENT RECEIVED - THANK YOU", "ANNUAL MEMBERSHIP FEE"];

// Only for names whose words really differ, or that need unusual capitals.
// Spaces, capitals, symbols and branch numbers are handled by shopKey.
const ONE_NAME: Record<string, string> = {
  BREWROOM: "Brew Room Cafe",
  QUICKCAB: "QuickCab",
  QUICKCABRIDES: "QuickCab",
};

/** The simple form used to compare names: "Tea-Point" and "TEAPOINT STORE 7" -> "TEAPOINT". */
export function shopKey(name: string): string {
  return name
    .toUpperCase()
    .replace(/ (STORE \d+|0\d+)$/, "") // a branch, but not the 21 in FUEL STATION 21
    .replace(/[^\p{L}\p{N}]/gu, ""); // everything except letters and digits
}

const titleCase = (text: string) =>
  text.toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());

/** The name as the file writes it, or null for transfers, cash, fees and interest. */
function writtenName(source: "bank" | "card", description: string): string | null {
  if (source === "card") {
    if (CARD_NOT_A_MERCHANT.includes(description)) return null;
    return description.replace(/ \*\d+$/, ""); // HOMEKART ONLINE *33325
  }
  for (const format of BANK_FORMATS) {
    const match = format.exec(description);
    if (match) return match[1]!;
  }
  return null;
}

/**
 * Returns a function that gives one clean name per shop or person. It starts with
 * the names already stored and remembers each new one, so a later spelling of the
 * same shop gets the same name.
 */
export function createMerchantNamer(storedNames: string[]) {
  const known = new Map<string, string>();
  for (const name of storedNames) {
    if (!known.has(shopKey(name))) known.set(shopKey(name), name);
  }

  return (source: "bank" | "card", description: string): string | null => {
    const written = writtenName(source, description);
    if (written === null) return null;
    const key = shopKey(written);
    const name = ONE_NAME[key] ?? known.get(key) ?? titleCase(written);
    known.set(key, name);
    return name;
  };
}
