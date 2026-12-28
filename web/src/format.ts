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

const monthName = (month: string, year: "2-digit" | "numeric") =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    year,
    timeZone: "UTC",
  });

/** "2026-05" -> "May 2026" */
export const formatMonth = (month: string) => monthName(month, "numeric");

/** "2026-05" -> "May 26", for the chart axis */
export const formatMonthShort = (month: string) => monthName(month, "2-digit");

/** "today 10:42", or the date for an older load. Shown in the user's own time zone. */
export function formatLastLoad(finishedAt: string): string {
  const time = new Date(finishedAt);
  const clock = time.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const isToday = time.toDateString() === new Date().toDateString();
  const day = isToday
    ? "today"
    : time.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return `${day} ${clock}`;
}

/** "2026-05-09" -> "9 May 2026" */
export const formatDate = (date: string) =>
  `${Number(date.slice(8))} ${formatMonth(date.slice(0, 7))}`;
