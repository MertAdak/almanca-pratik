// Test sonuçları: 3 ayrı günde hatasız bilinen kelime "temize çekilir". Kayıt SrsState.tests içinde.
import { WORDS, type Word } from "../data/vocab";
import { addDays, dayKey, isMastered, MASTERED, testOf, type SrsState, type TestRecord } from "./srs";

/** Hatasız 1. ve 2. günden sonra bekleme (gün). */
const GAPS = [3, 7];
/** Temize çekilen kelimenin ilk kontrolü; her başarılı kontrolde ikiye katlanır. */
const CHECK_GAP = 30;
const MAX_GAP = 180;

/**
 * Bir kelimenin testteki sonucunu işler. Hatasız: gün sayacı artar (günde en fazla bir kez).
 * Hatalı: sayaç sıfırlanır, kelime zorlanılanlara girer ve yarın yeniden sorulur.
 */
export function recordTest(state: SrsState, id: string, ok: boolean, now: Date = new Date()): SrsState {
  const rec = testOf(state, id);
  if (!rec) return state;
  const day = dayKey(now);
  let next;
  if (!ok) {
    next = { ...rec, ok, clean: 0, hard: true, last: day, gap: 1, due: addDays(day, 1) };
  } else {
    // Aynı günkü tekrar sayacı artırmaz, yalnızca "son çözüş hatasız" diye işaretlenir.
    if (rec.last === day) return lastOk(rec) ? state : { ...state, tests: { ...state.tests, [id]: { ...rec, ok } } };
    if (isMastered(rec)) {
      // Vadesinden önce çözülen kontrol aralığı uzatmaz.
      const gap = rec.due > day ? rec.gap : Math.min(MAX_GAP, rec.gap * 2);
      next = { ...rec, ok, hard: false, last: day, gap, due: rec.due > day ? rec.due : addDays(day, gap) };
    } else {
      const clean = rec.clean + 1;
      const done = clean >= MASTERED;
      // Öğrenildiği gün bilinen kelime ertesi gün yine sorulur: aynı günkü başarı pek bir şey göstermez.
      const gap = done ? CHECK_GAP : day === rec.first ? 1 : GAPS[clean - 1];
      next = { ...rec, ok, clean, hard: done ? false : rec.hard, last: day, gap, due: addDays(day, gap) };
    }
  }
  return {
    ...state,
    tests: { ...state.tests, [id]: next },
    // Test de çalışmadır: seri ve günlük grafik bunu da sayar.
    reviewsByDay: { ...state.reviewsByDay, [day]: (state.reviewsByDay[day] ?? 0) + 1 },
  };
}

/** Kelimenin son testteki sonucu; hiç test edilmediyse undefined. Eski kayıtta hata sayacı sıfırlamış olur. */
export const lastOk = (rec: TestRecord): boolean | undefined => (rec.last ? rec.ok ?? rec.clean > 0 : undefined);

export interface TestSummary { total: number; solved: number; wrong: number; /** En son test günü. */ last?: string }

/** Bir kelime grubunun test özeti: kaçı çözüldü, kaçı son çözüşte hatalı kaldı. */
export function testSummary(state: SrsState, words: Word[]): TestSummary {
  const out: TestSummary = { total: words.length, solved: 0, wrong: 0 };
  for (const { rec } of studied(state, words)) {
    const ok = lastOk(rec);
    if (ok === undefined) continue;
    out.solved++;
    if (!ok) out.wrong++;
    if (!out.last || rec.last! > out.last) out.last = rec.last;
  }
  return out;
}

const studied = (state: SrsState, words: Word[]) =>
  words.flatMap((word) => { const rec = testOf(state, word.id); return rec ? [{ word, rec }] : []; });

/** Test zamanı gelen kelimeler: zorlanılanlar önce, sonra en çok geciken. */
export function dueWords(state: SrsState, now: Date = new Date(), words: Word[] = WORDS): Word[] {
  const day = dayKey(now);
  return studied(state, words)
    .filter(({ rec }) => rec.due <= day)
    .sort((a, b) => Number(b.rec.hard) - Number(a.rec.hard) || a.rec.due.localeCompare(b.rec.due))
    .map((x) => x.word);
}

/** Hata yapılan ve henüz temize çekilmeyen kelimeler, en az ilerleyen önce. */
export function hardWords(state: SrsState, words: Word[] = WORDS): Word[] {
  return studied(state, words).filter(({ rec }) => rec.hard).sort((a, b) => a.rec.clean - b.rec.clean).map((x) => x.word);
}

export interface StudyDay {
  day: string;
  words: Word[];
  /** Temize çekilmemiş kelimeler: günün testinde bunlar sorulur. */
  open: Word[];
  hard: number;
}

/** Kelimeler ilk çalışıldıkları güne göre, en yeni gün önce. */
export function studyDays(state: SrsState, words: Word[] = WORDS): StudyDay[] {
  const days = new Map<string, StudyDay>();
  for (const { word, rec } of studied(state, words)) {
    const d = days.get(rec.first) ?? { day: rec.first, words: [], open: [], hard: 0 };
    d.words.push(word);
    if (!isMastered(rec)) d.open.push(word);
    if (rec.hard) d.hard++;
    days.set(rec.first, d);
  }
  return [...days.values()].sort((a, b) => b.day.localeCompare(a.day));
}

/** "1/3" ya da "temize çekildi"; hiç çalışılmamışsa boş. */
export function masteryLabel(state: SrsState, id: string): string {
  const rec = testOf(state, id);
  return !rec ? "" : isMastered(rec) ? "temize çekildi" : `${rec.clean}/${MASTERED}`;
}
