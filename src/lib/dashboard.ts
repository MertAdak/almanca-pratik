import { dayKey } from "./srs";

export interface DayPoint { key: string; label: string; value: number }

/** Son `days` günün değerleri, en eskisi önce; kaydı olmayan gün 0. */
export function series(log: Record<string, number>, days: number, now: Date = new Date()): DayPoint[] {
  const fmt = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" });
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1 - i));
    return { key: dayKey(d), label: fmt.format(d), value: log[dayKey(d)] ?? 0 };
  });
}
