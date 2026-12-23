import { createEmptyCard, fsrs, Rating, type State, type Card, type Grade } from "ts-fsrs";
import { WORDS, type Level, type Word } from "../data/vocab";
import { load, save, type KV } from "./storage";

/** de-tr / tr-de: kelime kartları; verb-forms: fiilin Präteritum ve Perfekt formları; grammar: yanlış yapılan gramer sorusu. */
export type Direction = "de-tr" | "tr-de" | "verb-forms" | "grammar";
export { Rating };

/** Kaydedilen kart: ts-fsrs Card, tarihler sayı olarak. */
export interface StoredCard {
  due: number;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: State;
  last_review: number | null;
}

export interface SrsState {
  cards: Record<string, StoredCard>; // anahtar: `${wordId}|${direction}`
  /** YYYY-MM-DD -> o gün tanıtılan yeni kart sayısı */
  newIntroduced: Record<string, number>;
  /** YYYY-MM-DD -> o gün açılan TR→DE kartı sayısı (eski kayıtlarda yok) */
  reverseIntroduced?: Record<string, number>;
  /** YYYY-MM-DD -> o gün açılan fiil formu kartı sayısı */
  verbIntroduced?: Record<string, number>;
  reviewsByDay: Record<string, number>;
  /** Sözlükten elle eklenen kelimeler: seviye seçimi ve günlük sınırdan bağımsız kuyruğa girer. */
  wanted?: string[];
  /** Kelime kimliği -> test durumu. Eski kartlarda yoktur; testOf karttan türetir. */
  tests?: Record<string, TestRecord>;
}

/** Bir kelimenin test durumu (günler YYYY-MM-DD). Kurallar: mastery.ts. */
export interface TestRecord {
  /** İlk çalışıldığı gün. */
  first: string;
  /** Hatasız gün sayısı; MASTERED olunca kelime temize çekilir. */
  clean: number;
  hard: boolean;
  /** Testte yeniden sorulacağı gün ve bekleme süresi. */
  due: string;
  gap: number;
  /** Son test günü: aynı gün iki kez sayılmaz. */
  last?: string;
  /** Son çözüşte hatasız mıydı; aynı günkü tekrar da günceller. Eski kayıtlarda yok: lastOk (mastery.ts) türetir. */
  ok?: boolean;
  /** Kartta son puan "Tekrar": oturum yarım kalırsa kart aynı gün yine gelir. */
  again?: boolean;
}

/** Temize çekmek için gereken hatasız gün sayısı. */
export const MASTERED = 3;
export const isMastered = (r: TestRecord) => r.clean >= MASTERED;

export const EMPTY_STATE: SrsState = { cards: {}, newIntroduced: {}, reviewsByDay: {} };

/** Kartta "Kolay" denen kelimenin ilk testi (gün). */
const EASY_GAP = 3;

const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: true });

export const cardKey = (wordId: string, dir: Direction) => `${wordId}|${dir}`;

export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toCard(s: StoredCard): Card {
  return {
    ...s,
    due: new Date(s.due),
    last_review: s.last_review == null ? undefined : new Date(s.last_review),
  } as Card;
}

function fromCard(c: Card): StoredCard {
  return {
    due: c.due.getTime(),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsed_days: c.elapsed_days,
    scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state,
    last_review: c.last_review ? c.last_review.getTime() : null,
  };
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

/** Kelimenin test durumu; kaydı olmayan eski kart 0/3'ten başlar. Kartı yoksa undefined. */
export function testOf(state: SrsState, wordId: string): TestRecord | undefined {
  const rec = state.tests?.[wordId];
  if (rec) return rec;
  const c = state.cards[cardKey(wordId, "de-tr")];
  if (!c) return undefined;
  const hard = [c, state.cards[cardKey(wordId, "tr-de")]].some((x) => !!x && (x.lapses > 0 || x.difficulty >= 7));
  const first = dayKey(new Date(c.last_review ?? c.due));
  return { first, clean: 0, hard, due: addDays(first, 1), gap: 1 };
}

export interface QueueItem {
  word: Word;
  dir: Direction;
  isNew: boolean;
}

/**
 * Bugünün kelime kartları: "Tekrar" denip yarım kalanlar, elle eklenenler ve günlük sınıra kadar yeni kelimeler.
 * Önceki günlerin kelimeleri burada gelmez; onlar Test sekmesinde tekrar edilir (mastery.ts).
 */
export function buildQueue(
  state: SrsState,
  levels: Level[],
  newPerDay: number,
  now: Date = new Date(),
  words: Word[] = WORDS,
): QueueItem[] {
  const levelSet = new Set(levels);
  const wanted = new Set(state.wanted);
  const today = dayKey(now);
  const again: Word[] = [];
  const added: Word[] = [];
  const fresh: Word[] = [];
  for (const w of words) {
    const rec = testOf(state, w.id);
    if (rec) {
      if (rec.again && rec.first === today) again.push(w);
    } else if (wanted.has(w.id)) added.push(w);
    else if (levelSet.has(w.lv)) fresh.push(w);
  }
  const remaining = Math.max(0, newPerDay - (state.newIntroduced[today] ?? 0));
  return [...again, ...added, ...fresh.slice(0, Math.max(0, remaining - added.length))]
    .map((word) => ({ word, dir: "de-tr", isNew: true }));
}

/** Bir kartı puanlar ve yeni durumu döner (state değiştirilmez). */
export function grade(
  state: SrsState,
  wordId: string,
  dir: Direction,
  rating: Grade,
  now: Date = new Date(),
): SrsState {
  const key = cardKey(wordId, dir);
  const existing = state.cards[key];
  const card = existing ? toCard(existing) : createEmptyCard(now);
  const { card: next } = scheduler.next(card, now, rating);
  const day = dayKey(now);
  const newIntroduced = { ...state.newIntroduced };
  const reverseIntroduced = { ...state.reverseIntroduced };
  const verbIntroduced = { ...state.verbIntroduced };
  if (!existing && dir === "verb-forms") verbIntroduced[day] = (verbIntroduced[day] ?? 0) + 1;
  if (!existing && dir === "de-tr") newIntroduced[day] = (newIntroduced[day] ?? 0) + 1;
  if (!existing && dir === "tr-de") reverseIntroduced[day] = (reverseIntroduced[day] ?? 0) + 1;
  let tests = state.tests;
  if (dir === "de-tr") {
    const rec = existing ? testOf(state, wordId)! : { first: day, clean: 0, hard: false };
    const hard = rec.hard || rating === Rating.Again || rating === Rating.Hard;
    // Kelime kartı bir kez çalışılır; sonrası testte.
    const gap = rating === Rating.Easy && !hard ? EASY_GAP : 1;
    tests = { ...tests, [wordId]: { ...rec, hard, gap, due: addDays(day, gap), again: rating === Rating.Again } };
  }
  return {
    ...state,
    tests,
    cards: { ...state.cards, [key]: fromCard(next) },
    newIntroduced,
    reverseIntroduced,
    verbIntroduced,
    reviewsByDay: { ...state.reviewsByDay, [day]: (state.reviewsByDay[day] ?? 0) + 1 },
  };
}

/** Kelimeyi elle eklenenlere koyar ya da çıkarır. */
export function toggleWanted(state: SrsState, id: string): SrsState {
  const wanted = state.wanted ?? [];
  return { ...state, wanted: wanted.includes(id) ? wanted.filter((w) => w !== id) : [...wanted, id] };
}

/** "10 dk", "3 sa", "3 g", "2 ay" */
export function formatSpan(ms: number): string {
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `${Math.max(1, mins)} dk`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)} sa`;
  const days = Math.round(mins / 1440);
  return days < 30 ? `${days} g` : `${Math.round(days / 30)} ay`;
}

/** Puan butonlarının altında gösterilecek aralıklar ("10 dk", "3 g"). */
export function previewIntervals(state: SrsState, wordId: string, dir: Direction, now = new Date()) {
  const existing = state.cards[cardKey(wordId, dir)];
  const card = existing ? toCard(existing) : createEmptyCard(now);
  const p = scheduler.repeat(card, now);
  const fmt = (d: Date) => formatSpan(d.getTime() - now.getTime());
  return {
    [Rating.Again]: fmt(p[Rating.Again].card.due),
    [Rating.Hard]: fmt(p[Rating.Hard].card.due),
    [Rating.Good]: fmt(p[Rating.Good].card.due),
    [Rating.Easy]: fmt(p[Rating.Easy].card.due),
  } as Record<Grade, string>;
}

/** Seviye bazında ilerleme: temize çekilen kelime sayısı. */
export function levelProgress(state: SrsState, words: Word[] = WORDS) {
  const out: Record<string, { total: number; learned: number }> = {};
  for (const w of words) {
    const o = (out[w.lv] ??= { total: 0, learned: 0 });
    o.total++;
    const rec = testOf(state, w.id);
    if (rec && isMastered(rec)) o.learned++;
  }
  return out;
}

export function streak(state: SrsState, now = new Date()): number {
  let n = 0;
  const d = new Date(now);
  if (!state.reviewsByDay[dayKey(d)]) d.setDate(d.getDate() - 1);
  while (state.reviewsByDay[dayKey(d)]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export const loadSrs = (kv: KV) => load<SrsState>(kv, "srs", EMPTY_STATE);
export const saveSrs = (kv: KV, s: SrsState) => save(kv, "srs", s);

/**
 * Oyunda yanlış yapılan kartı öne alır: vadesini şimdiye çeker; kelimeyse zorlanılanlara ve bugünün tekrar testine koyar.
 * Puanlamaz (FSRS geçmişi bozulmaz); hiç çalışılmamış ya da zaten öne alınmış kartta bir şey yapmaz.
 */
export function markWeak(state: SrsState, wordId: string, now: Date = new Date(), dir: Direction = "de-tr"): SrsState {
  const key = cardKey(wordId, dir);
  const c = state.cards[key];
  if (!c) return state;
  let next = state;
  const rec = dir === "de-tr" ? testOf(state, wordId) : undefined;
  const today = dayKey(now);
  if (rec && (!rec.hard || rec.due > today)) {
    next = { ...next, tests: { ...next.tests, [wordId]: { ...rec, hard: true, due: rec.due < today ? rec.due : today } } };
  }
  return c.due <= now.getTime() ? next : { ...next, cards: { ...next.cards, [key]: { ...c, due: now.getTime() } } };
}
