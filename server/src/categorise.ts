import type { CategoryName } from "./categories.ts";
import { shopKey } from "./merchants.ts";

// 1. What the description says about the kind of payment. Used for bank lines.
const DESCRIPTION_RULES: ReadonlyArray<[RegExp, CategoryName]> = [
  [/^BILLPAY .*CREDIT CARD/, "Transfers"], // the card file already lists what was bought
  [/^TRF (TO|FROM) OWN A\/C/, "Transfers"],
  [/^NEFT CR-.*(SALARY|BONUS)/, "Income"],
  [/^INTEREST CREDIT/, "Income"],
  [/MUTUAL FUND/, "Investments"],
  [/INSURANCE/, "Insurance"],
  [/^IMPS-.*-RENT /, "Rent"],
  [/^ATM WDL/, "Cash & wallet"],
  [/ALERT CHARGES/, "Fees"],
];

// 2. The shop or person, so the same shop gets the same category in both files.
const MERCHANTS: Partial<Record<CategoryName, string[]>> = {
  Groceries: ["Fresh Mart", "Daily Basket"],
  "Eating out": [
    "Tea Point",
    "Green Bowl",
    "Brew Room Cafe",
    "Pizza Corner",
    "Spice Garden Restaurant",
  ],
  Shopping: ["Homekart Online", "Style Street", "Gadget World", "Book House"],
  Transport: ["QuickCab", "Metro Rail Recharge", "Fuel Station 21"],
  Travel: ["Skyways Air", "Stayinn Hotels"],
  Bills: [
    "City Power Board",
    "Aqua Water And Maintenance",
    "Fibernet Broadband",
    "Talkmobile Recharge",
  ],
  Subscriptions: ["Streamflix", "Tunebox", "Cloudbox Storage"],
  Entertainment: ["Cineplex Movies"],
  Health: ["Pharmacy Plus", "Care Clinic", "Fitzone Gym"],
  Education: ["Learnhub Courses"],
  "Friends & family": ["K Colleague", "P Friend", "M Cousin"],
  "Cash & wallet": ["Payzip Wallet"],
};

// By the simple form of the name, so "Tea Point" and "Teapoint" are the same shop.
const CATEGORY_BY_SHOP = new Map(
  Object.entries(MERCHANTS).flatMap(([category, names]) =>
    names.map((name) => [shopKey(name), category as CategoryName] as const),
  ),
);

// 3. The card company's own label, for shops we do not know.
const CATEGORY_BY_CARD_LABEL = new Map<string, CategoryName>([
  ["PAYMENT", "Transfers"],
  ["FEE", "Fees"],
  ["FOOD_AND_DRINK", "Eating out"],
  ["GROCERY", "Groceries"],
  ["SHOPPING", "Shopping"],
  ["TRANSPORT", "Transport"],
  ["FUEL", "Transport"],
  ["TRAVEL", "Travel"],
  ["ENTERTAINMENT", "Entertainment"],
  ["HEALTH", "Health"],
  ["EDUCATION", "Education"],
]);

/** Tries the three kinds of rule in order. Anything still unknown is "Other". */
export function categorise(t: {
  source: "bank" | "card";
  description: string;
  merchant: string | null;
  cardLabel: string | null;
}): CategoryName {
  if (t.source === "bank") {
    const rule = DESCRIPTION_RULES.find(([pattern]) => pattern.test(t.description));
    if (rule) return rule[1];
  }
  return (
    CATEGORY_BY_SHOP.get(shopKey(t.merchant ?? "")) ??
    CATEGORY_BY_CARD_LABEL.get(t.cardLabel ?? "") ??
    "Other"
  );
}
