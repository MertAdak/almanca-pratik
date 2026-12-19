import { dayKey } from "./srs";
import { browserKV, load, save, type KV } from "./storage";

/** Her çalışma türünün puanı; bir saatlik çalışma yaklaşık günlük hedef kadar puan getirir. */
export const XP = {
  card: 2,
  verbCard: 3,
  sentence: 6,
  sentenceCorrect: 10,
  gameRound: 10,
  /** Oyunlarda her doğru cevap */
  point: 1,
} as const;

export const DAILY_XP_GOAL = 300;

type XpLog = Record<string, number>;

export function addXp(n: number, kv: KV = browserKV, now: Date = new Date()): number {
  const log = load<XpLog>(kv, "xp", {});
  const day = dayKey(now);
  const v = Math.max(0, (log[day] ?? 0) + n);
  save(kv, "xp", { ...log, [day]: v });
  return v;
}

export function xpOn(day: Date, kv: KV = browserKV): number {
  return load<XpLog>(kv, "xp", {})[dayKey(day)] ?? 0;
}

/** Son 7 günün puanı, en eskisi önce. */
export function xpWeek(kv: KV = browserKV, now: Date = new Date()): number[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    return xpOn(d, kv);
  });
}
