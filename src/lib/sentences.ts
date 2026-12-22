// Örnek cümlelerden alıştırma üretir: boşluk doldurma ve cümle dizme.
import type { Word } from "../data/vocab";
import { shuffle } from "./shuffle";

export interface Gap { before: string; answer: string; after: string; tr?: string }

/** Kelimenin cümlede aynen geçtiği ilk örnekte o yeri boşluk yapar; bulunamazsa null. */
export function gapOf(w: Word): Gap | null {
  for (const e of w.ex ?? []) {
    const form = e.form ?? w.l;
    if (/\s/.test(form)) continue;
    const escaped = form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Cümle başında büyük harfle geçebilir.
    const first = `[${escaped[0].toLocaleUpperCase("de")}${escaped[0]}]`;
    const re = new RegExp(`(?<![\\p{L}-])${/\p{L}/u.test(escaped[0]) ? first + escaped.slice(1) : escaped}(?![\\p{L}-])`, "u");
    const m = re.exec(e.de);
    if (m) return { before: e.de.slice(0, m.index), answer: m[0], after: e.de.slice(m.index + m[0].length), tr: e.tr };
  }
  return null;
}

/** Doğru cevap + aynı seviye ve türden 3 çeldirici, karışık. Yeterli kelime yoksa null. */
export function gapOptions(w: Word, gap: Gap, words: Word[], random: () => number = Math.random): string[] | null {
  const atStart = gap.before.trim() === "";
  const low = (s: string) => s.toLocaleLowerCase("de");
  const seen = new Set([low(gap.answer)]);
  const out: string[] = [];
  const pool = words.filter((o) => o.id !== w.id && o.lv === w.lv && o.p === w.p && o.a === w.a);
  for (const o of shuffle(pool, random)) {
    let form = o.ex?.find((e) => e.form)?.form ?? o.l;
    if (/[\s/()]/.test(form) || seen.has(low(form))) continue;
    seen.add(low(form));
    if (atStart) form = form[0].toLocaleUpperCase("de") + form.slice(1);
    out.push(form);
    if (out.length === 3) return shuffle([gap.answer, ...out], random);
  }
  return null;
}

export interface Order { tokens: string[]; end: string; tr?: string }

/** 4–10 kelimelik tek cümlelik ilk örnek; son noktalama ayrı tutulur. */
export function orderOf(w: Word): Order | null {
  for (const e of w.ex ?? []) {
    const m = /^(.*?)([.!?]+)$/.exec(e.de.trim());
    if (!m || /[.!?;:"„“()]/.test(m[1])) continue;
    const tokens = m[1].split(/\s+/);
    if (tokens.length >= 4 && tokens.length <= 10) return { tokens, end: m[2], tr: e.tr };
  }
  return null;
}
