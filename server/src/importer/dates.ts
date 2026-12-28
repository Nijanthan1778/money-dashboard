/** True for a YYYY-MM-DD date that exists in the calendar, so not 2026-02-31. */
export function isRealDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const date = new Date(`${iso}T00:00:00Z`);
  // JavaScript rolls 31 Feb over to 3 March, so check that the date survived.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso);
}
