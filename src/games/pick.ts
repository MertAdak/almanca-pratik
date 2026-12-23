import { WORDS, type Level, type Word } from "../data/vocab";
import { cardKey, dayKey, testOf, type SrsState } from "../lib/srs";
import { browserKV, load, save, type KV } from "../lib/storage";

function shuffle<T>(xs: T[], rng: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Oyun için kelime seçer: önce çalışılmış ve zorlanılan kelimeler (çok unutulan, düşük kararlılık),
 * sonra seçili seviyelerden rastgele. Sonuç karışık sıradadır, tekrar içermez.
 */
export function pickGameWords(
  srs: SrsState,
  levels: Level[],
  n: number,
  accept: (w: Word) => boolean = () => true,
  rng: () => number = Math.random,
  words: Word[] = WORDS,
): Word[] {
  const pool = words.filter((w) => levels.includes(w.lv) && accept(w));
  const studied = pool
    .map((w) => ({ w, c: srs.cards[cardKey(w.id, "de-tr")], hard: Number(testOf(srs, w.id)?.hard ?? false) }))
    .filter((x) => x.c)
    .sort((a, b) => b.hard - a.hard || b.c.lapses - a.c.lapses || a.c.stability - b.c.stability)
    .slice(0, n * 3)
    .map((x) => x.w);
  const weak = shuffle(studied, rng).slice(0, Math.ceil(n * 0.6));
  const chosen = new Set(weak.map((w) => w.id));
  const rest = shuffle(pool.filter((w) => !chosen.has(w.id)), rng).slice(0, n - weak.length);
  return shuffle([...weak, ...rest], rng);
}

export type GameId = "match" | "rain" | "aux" | "table" | "pattern" | "dictation" | "gap" | "order";
export interface GameStats {
  /** Eşleştirme: en kısa süre (saniye); Artikel yağmuru: en yüksek skor. */
  best: Partial<Record<GameId, number>>;
  /** YYYY-MM-DD -> o gün oynanan tur sayısı */
  playedDays: Record<string, number>;
}
const EMPTY: GameStats = { best: {}, playedDays: {} };

export const loadGameStats = (kv: KV = browserKV) => load<GameStats>(kv, "games", EMPTY);

/** Bir turu kaydeder; yeni rekorsa true döner. lowerIsBetter: süre gibi küçük olanın iyi olduğu skorlar. */
export function recordRound(id: GameId, score: number, lowerIsBetter: boolean, kv: KV = browserKV, now = new Date()): boolean {
  const s = loadGameStats(kv);
  const prev = s.best[id];
  const record = prev == null || (lowerIsBetter ? score < prev : score > prev);
  const day = dayKey(now);
  save(kv, "games", {
    best: record ? { ...s.best, [id]: score } : s.best,
    playedDays: { ...s.playedDays, [day]: (s.playedDays[day] ?? 0) + 1 },
  });
  return record;
}
