import { createEmptyCard, fsrs, Rating, State, type Card, type Grade } from "ts-fsrs";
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
}

export const EMPTY_STATE: SrsState = { cards: {}, newIntroduced: {}, reviewsByDay: {} };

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

export interface QueueItem {
  word: Word;
  dir: Direction;
  isNew: boolean;
}

/**
 * Bugünkü kuyruk: seçili seviyelerde vadesi gelen kartlar (en eskisi önce),
 * ardından günlük limite kadar yeni kelimeler. Yeni kelime önce DE→TR yönüyle gelir;
 * TR→DE kartı, DE→TR kartı öğrenildikten (Review aşaması) sonraki bir günde açılır;
 * günde en fazla `newPerDay` TR→DE kartı açılır, yığılma olmasın diye.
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
  const pool = words.filter((w) => levelSet.has(w.lv) || wanted.has(w.id));
  const t = now.getTime();

  const due: { item: QueueItem; due: number }[] = [];
  const fresh: QueueItem[] = [];
  const unlock: { item: QueueItem; due: number }[] = [];
  for (const w of pool) {
    const de = state.cards[cardKey(w.id, "de-tr")];
    const tr = state.cards[cardKey(w.id, "tr-de")];
    if (!de) {
      fresh.push({ word: w, dir: "de-tr", isNew: true });
      continue;
    }
    if (de.due <= t) due.push({ item: { word: w, dir: "de-tr", isNew: false }, due: de.due });
    if (tr) {
      if (tr.due <= t) due.push({ item: { word: w, dir: "tr-de", isNew: false }, due: tr.due });
    } else if (
      de.state === State.Review &&
      de.last_review != null &&
      dayKey(new Date(de.last_review)) !== dayKey(now)
    ) {
      unlock.push({ item: { word: w, dir: "tr-de", isNew: true }, due: de.last_review });
    }
  }
  const today = dayKey(now);
  const unlockLeft = Math.max(0, newPerDay - (state.reverseIntroduced?.[today] ?? 0));
  unlock.sort((a, b) => a.due - b.due);
  due.push(...unlock.slice(0, unlockLeft));
  due.sort((a, b) => a.due - b.due);

  const remaining = Math.max(0, newPerDay - (state.newIntroduced[today] ?? 0));
  const added = fresh.filter((q) => wanted.has(q.word.id));
  const rest = fresh.filter((q) => !wanted.has(q.word.id));
  return [...due.map((d) => d.item), ...added, ...rest.slice(0, Math.max(0, remaining - added.length))];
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
  return {
    ...state,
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

/** Seçili seviyelerde gelecekteki en yakın vade (yoksa null). */
export function nextDue(
  state: SrsState,
  levels: Level[],
  now: Date = new Date(),
  words: Word[] = WORDS,
  dirs: Direction[] = ["de-tr", "tr-de"],
): number | null {
  const levelSet = new Set(levels);
  const ids = new Set([...words.filter((w) => levelSet.has(w.lv)).map((w) => w.id), ...(state.wanted ?? [])]);
  let min: number | null = null;
  for (const [key, c] of Object.entries(state.cards)) {
    if (c.due > now.getTime() && ids.has(key.split("|")[0]) && dirs.includes(key.split("|")[1] as Direction) && (min == null || c.due < min)) min = c.due;
  }
  return min;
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

/** Seviye bazında ilerleme: en az bir kez çalışılmış ve "Review" aşamasına geçmiş kelime oranı. */
export function levelProgress(state: SrsState, words: Word[] = WORDS) {
  const out: Record<string, { total: number; learned: number }> = {};
  for (const w of words) {
    const o = (out[w.lv] ??= { total: 0, learned: 0 });
    o.total++;
    const c = state.cards[cardKey(w.id, "de-tr")];
    if (c && c.state === State.Review) o.learned++;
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
 * Oyunda yanlış yapılan kelimeyi tekrara öne alır: DE→TR kartının vadesini şimdiye çeker.
 * Puanlamaz (FSRS geçmişi bozulmaz); hiç çalışılmamış ya da zaten vadesi gelmiş kartta bir şey yapmaz.
 */
export function markWeak(state: SrsState, wordId: string, now: Date = new Date(), dir: Direction = "de-tr"): SrsState {
  const key = cardKey(wordId, dir);
  const c = state.cards[key];
  if (!c || c.due <= now.getTime()) return state;
  return { ...state, cards: { ...state.cards, [key]: { ...c, due: now.getTime() } } };
}
