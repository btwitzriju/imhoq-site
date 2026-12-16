// The course length counts from the batch start date, or from the day of enrolment if that is later (or no batch date is set).
export function courseEnd(enrolledAt: Date | string, startsOn: Date | string | null, days: number | null): Date | null {
  if (!days) return null;
  const e = new Date(enrolledAt);
  const s = startsOn ? new Date(startsOn) : null;
  const start = s && s > e ? s : e;
  return new Date(start.getTime() + days * 86_400_000);
}
export const fmtDate = (d: Date | string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
export const fmtDateTime = (d: Date | string) => new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
