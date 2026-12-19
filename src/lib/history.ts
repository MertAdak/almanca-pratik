import { dayKey } from "./srs";
import type { Submission } from "./store";

export const FIX_DAYS = 3;

/** Bugün dahil son `days` takvim günündeki hatalı gönderimler, en yenisi önce. */
export function recentFixes(subs: Submission[], now: Date = new Date(), days = FIX_DAYS): Submission[] {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1)).getTime();
  return subs.filter((s) => s.at >= from && s.result?.errors.length).reverse();
}

/** Gün başlığı: "Bugün", "Dün" ya da tarih. */
export function dayLabel(at: number, now: Date = new Date()): string {
  const key = dayKey(new Date(at));
  if (key === dayKey(now)) return "Bugün";
  if (key === dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return "Dün";
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" }).format(at);
}
