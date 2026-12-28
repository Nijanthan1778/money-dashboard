const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 2 });

export const formatPaise = (paise: number) => rupees.format(paise / 100);
export const formatPaiseShort = (paise: number) => `₹${compact.format(paise / 100)}`;

/** "2026-05" -> "May 26" */
export const formatMonth = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
