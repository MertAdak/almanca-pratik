import type { Word } from "../data/vocab";
import { VERBS } from "./verbs";

/** Bir kökün son ünlü grubu (çift ünlüler önce: ie, ei, au …). */
const VOWEL = /(ie|ei|ai|au|eu|äu|[aeiouäöü])/g;
function lastVowel(s: string): string | null {
  const m = s.match(VOWEL);
  return m ? m[m.length - 1] : null;
}

const stripInf = (s: string) => (s.endsWith("en") ? s.slice(0, -2) : s.endsWith("n") ? s.slice(0, -1) : s);
/** sein/haben/werden/tun kendi başına düzensiz; desen gruplarına girmez. */
const OUTSIDE = new Set(["sein", "haben", "werden", "tun"]);

/**
 * Güçlü fiilin ünlü deseni: mastar – Präteritum – Partizip II kök ünlüleri, ör. finden → "i–a–u".
 * Karışık fiiller (brachte, kannte), -e ile biten Präteritum ve -en ile bitmeyen Partizip desen dışı: null.
 */
export function patternOf(w: Word): string | null {
  const pt = (w.v?.pt ?? "").split(" ")[0];
  const p2 = w.v?.p2 ?? "";
  // "fit sein" gibi öbekler desene girmez.
  if (!pt || !p2 || w.l.includes(" ") || OUTSIDE.has(w.l) || pt.endsWith("e") || !p2.endsWith("en")) return null;
  const a = lastVowel(stripInf(w.l)), b = lastVowel(pt), c = lastVowel(p2.slice(0, -2));
  return a && b && c ? `${a}–${b}–${c}` : null;
}

/** Ders kitaplarında desenleri öğretmek için kullanılan fiiller; örneklerde ve turlarda önce gelir. */
const CLASSIC = [
  "finden", "trinken", "singen", "helfen", "nehmen", "sprechen", "fahren", "tragen", "schlafen", "halten",
  "bleiben", "schreiben", "geben", "lesen", "sehen", "essen", "fliegen", "schließen", "verlieren", "schneiden",
  "greifen", "kommen", "gehen", "stehen", "beginnen", "schwimmen", "laufen", "rufen", "liegen", "sitzen",
  "bitten", "fangen", "heißen", "lügen", "heben", "stoßen", "schwören", "waschen", "fallen", "treffen",
];
/** Kaba kelimeler alıştırmalarda kullanılmaz. */
const VULGAR = new Set(["scheißen", "bescheißen", "pissen", "anpissen", "kotzen"]);

/** Başka bir fiilin bileşiği olmayan fiil (bekommen değil, kommen). */
function isBase(w: Word, group: Word[]): boolean {
  return !group.some((o) => o !== w && w.l.length > o.l.length && w.l.endsWith(o.l));
}

export interface PatternGroup {
  key: string;
  /** Temel fiiller önce, sonra bileşikler; ikisi de A1'den C1'e. */
  verbs: Word[];
  examples: Word[];
}

const LEVEL_ORDER = ["A1", "A2", "B1", "B2", "C1"];

function buildGroups(verbs: Word[]): PatternGroup[] {
  const by = new Map<string, Word[]>();
  for (const w of verbs) {
    if (VULGAR.has(w.l)) continue;
    const k = patternOf(w);
    if (k) by.set(k, [...(by.get(k) ?? []), w]);
  }
  return [...by.entries()]
    .filter(([, vs]) => vs.length >= 3)
    .map(([key, vs]) => {
      const lv = (w: Word) => LEVEL_ORDER.indexOf(w.lv);
      const classic = (w: Word) => { const i = CLASSIC.indexOf(w.l); return i < 0 ? CLASSIC.length : i; };
      const sorted = [...vs].sort((a, b) =>
        classic(a) - classic(b) || Number(isBase(b, vs)) - Number(isBase(a, vs)) || lv(a) - lv(b) || a.l.length - b.l.length);
      return { key, verbs: sorted, examples: sorted.slice(0, 3) };
    })
    .sort((a, b) => b.verbs.length - a.verbs.length);
}

export const PATTERN_GROUPS: PatternGroup[] = buildGroups(VERBS);

/** Tur için fiiller: önce temel fiiller ve seçili seviyeler, sonra diğerleri; en fazla n. */
export function pickPatternRound(group: PatternGroup, levels: string[], n = 8): Word[] {
  const inLevel = group.verbs.filter((w) => levels.includes(w.lv));
  const rest = group.verbs.filter((w) => !levels.includes(w.lv));
  const base = group.examples;
  const seen = new Set<string>();
  return [...base, ...inLevel, ...rest].filter((w) => !seen.has(w.id) && seen.add(w.id)).slice(0, n);
}
