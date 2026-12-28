// The fixed master list. `kind` decides how a category counts in the totals.
export type Kind = "income" | "expense" | "transfer" | "investment";

export const CATEGORIES = [
  { name: "Income", kind: "income" },
  { name: "Rent", kind: "expense" },
  { name: "Groceries", kind: "expense" },
  { name: "Eating out", kind: "expense" },
  { name: "Shopping", kind: "expense" },
  { name: "Transport", kind: "expense" },
  { name: "Travel", kind: "expense" },
  { name: "Bills", kind: "expense" },
  { name: "Subscriptions", kind: "expense" },
  { name: "Entertainment", kind: "expense" },
  { name: "Health", kind: "expense" },
  { name: "Education", kind: "expense" },
  { name: "Insurance", kind: "expense" },
  { name: "Friends & family", kind: "expense" },
  { name: "Cash & wallet", kind: "expense" },
  { name: "Fees", kind: "expense" },
  { name: "Other", kind: "expense" },
  { name: "Investments", kind: "investment" },
  { name: "Transfers", kind: "transfer" },
] as const satisfies ReadonlyArray<{ name: string; kind: Kind }>;

/** Only these names are allowed, so a misspelled category does not compile. */
export type CategoryName = (typeof CATEGORIES)[number]["name"];
