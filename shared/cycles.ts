export type CycleBudget = {
  allowanceUsd: number | null;
  billingDay: number;
  timeZone: string;
};
const formatters = new Map<string, Intl.DateTimeFormat>();
function localDate(at: number, zone: string) {
  let formatter = formatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    formatters.set(zone, formatter);
  }
  const parts = formatter.formatToParts(new Date(at));
  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)!.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}
function boundary(year: number, month: number, day: number, zone: string) {
  const normalized = new Date(Date.UTC(year, month - 1, 1));
  year = normalized.getUTCFullYear();
  month = normalized.getUTCMonth() + 1;
  day = Math.min(day, new Date(Date.UTC(year, month, 0)).getUTCDate());
  const target = year * 10000 + month * 100 + day;
  let low = Date.UTC(year, month - 1, day) - 48 * 3600000,
    high = low + 96 * 3600000;
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2),
      date = localDate(mid, zone),
      stamp = date.year * 10000 + date.month * 100 + date.day;
    if (stamp < target) low = mid;
    else high = mid;
  }
  return high;
}
export function cycleWindow(
  now: number,
  budget: CycleBudget,
  manualStart?: number,
) {
  const date = localDate(now, budget.timeZone);
  const current = boundary(
    date.year,
    date.month,
    budget.billingDay,
    budget.timeZone,
  );
  const start =
    now >= current
      ? current
      : boundary(date.year, date.month - 1, budget.billingDay, budget.timeZone);
  const end =
    now >= current
      ? boundary(date.year, date.month + 1, budget.billingDay, budget.timeZone)
      : current;
  return {
    start:
      manualStart !== undefined && manualStart <= now
        ? Math.max(start, manualStart)
        : start,
    end,
  };
}
