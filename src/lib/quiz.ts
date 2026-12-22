// Çalışılan kelimeler için test: her kelime kolaydan zora üç aşamadan geçer, yanlış bilinen aynı aşamada geri gelir.
import { displayLemma, type Word } from "../data/vocab";
import { shuffle } from "./shuffle";
import { cardKey, type SrsState } from "./srs";
import { browserKV, load, save, type KV } from "./storage";

/** 0: Almanca → Türkçe seçmeli, 1: Türkçe → Almanca seçmeli, 2: Türkçe → Almanca yazarak. */
/** YYYY-MM-DD -> o gün bitirilen test sayısı (kv: quizDays). */
export const quizzesOn = (day: string, kv: KV = browserKV) => load<Record<string, number>>(kv, "quizDays", {})[day] ?? 0;
export function recordQuiz(day: string, kv: KV = browserKV) {
  save(kv, "quizDays", { ...load<Record<string, number>>(kv, "quizDays", {}), [day]: quizzesOn(day, kv) + 1 });
}

export type Stage = 0 | 1 | 2;
export interface Question { id: string; stage: Stage }

/** Kartı olan kelimeler, en zorlanılan önce (çok unutulan, sonra düşük kararlılık). */
export function studiedWords(srs: SrsState, words: Word[]): Word[] {
  return words
    .map((w) => ({ w, c: srs.cards[cardKey(w.id, "de-tr")] }))
    .filter((x) => x.c)
    .sort((a, b) => b.c.lapses - a.c.lapses || a.c.stability - b.c.stability)
    .map((x) => x.w);
}

/** Önce herkesin ilk aşaması, sonra ikinci ve üçüncü: aynı kelime art arda sorulmaz. */
export function buildQuiz(words: Word[], random: () => number = Math.random): Question[] {
  return ([0, 1, 2] as const).flatMap((stage) => shuffle(words, random).map((w) => ({ id: w.id, stage })));
}

/** Cevaptan sonraki kuyruk. Yanlışsa soru birkaç soru sonra yeniden sorulur; kelimenin zor aşamaları onun arkasında kalır. */
export function nextQueue(queue: Question[], ok: boolean, gap = 3): Question[] {
  const [q, ...rest] = queue;
  if (ok || !q) return rest;
  const at = Math.min(gap, rest.length);
  const later = (x: Question) => x.id === q.id && x.stage > q.stage;
  return [...rest.slice(0, at).filter((x) => !later(x)), q, ...rest.slice(0, at).filter(later), ...rest.slice(at)];
}

const meaning = (w: Word) => w.tr.slice(0, 2).join(", ");
export const optionLabel = (w: Word, stage: Stage) => (stage === 0 ? meaning(w) : displayLemma(w));

/** Doğru kelime + aynı tür ve seviyeden 3 çeldirici, karışık; görünen metinler birbirinden farklı. */
export function choices(word: Word, stage: Stage, words: Word[], random: () => number = Math.random): Word[] {
  const seen = new Set([optionLabel(word, stage)]);
  const taken = new Set(word.tr);
  const out: Word[] = [word];
  for (const o of shuffle(words.filter((o) => o.p === word.p && o.lv === word.lv && o.id !== word.id), random)) {
    if (!o.tr.length || seen.has(optionLabel(o, stage)) || o.tr.some((t) => taken.has(t))) continue;
    seen.add(optionLabel(o, stage));
    out.push(o);
    if (out.length === 4) break;
  }
  return shuffle(out, random);
}
