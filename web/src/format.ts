const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export const formatPaise = (paise: number) => rupees.format(paise / 100);

/** "₹70K" or "₹1.05L". Written by hand because some browsers shorten thousand to "T". */
export function formatPaiseShort(paise: number): string {
  const amount = paise / 100;
  const size = Math.abs(amount);
  const short = (unit: number) => Number((amount / unit).toFixed(2));
  if (size >= 100_000) return `₹${short(100_000)}L`;
  if (size >= 1_000) return `₹${short(1_000)}K`;
  return `₹${amount}`;
}

/** "2026-05" -> "May 26" */
export const formatMonth = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
