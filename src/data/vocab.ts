import raw from "./vocab.json";

export const LEVELS = ["A1", "A2", "B1", "B2", "C1"] as const;
export type Level = (typeof LEVELS)[number];

export interface VerbForms {
  pr?: string | null; // Präsens 3. tekil
  pt?: string | null; // Präteritum 3. tekil
  p2?: string | null; // Partizip II
  pf?: string | null; // Perfekt 3. tekil
  aux?: string | null; // haben | sein | haben/sein
  g?: boolean; // yardımcı fiil kuralla tahmin edildi
}

export interface Word {
  id: string;
  l: string; // lemma
  lv: Level;
  p: "noun" | "verb" | "other";
  tr: string[];
  a?: "der" | "die" | "das" | string;
  pl?: string;
  v?: VerbForms;
  ex?: { de: string; en: string }[];
  u?: 1; // Türkçe anlam doğrulanmadı
}

/**
 * Veri setinde bazı fiil formları eski yazımla (1996 öncesi) girilmiş: "mußte", "paßte", "gewußt".
 * Lemmada "ss" varsa "ßt" bugünkü yazımla "sst" olur (müssen → musste). Uzun ünlüden sonraki ß
 * doğrudur ve korunur (essen → aß, wissen → weiß). Kelime sonundaki kısa ünlü + ß da "ss" olur
 * (schloß → schloss).
 */
export function modernizeVerb(w: Word): Word {
  if (w.p !== "verb" || !w.v) return w;
  const ss = w.l.includes("ss");
  // Kelime sonunda kısa o/u/i'den sonra ß → ss (schloß → schloss, muß → muss, riß → riss);
  // ie/ei sonrası (ließ, weiß) ve a sonrası (aß, saß) uzun ünlüdür, ß kalır.
  const word = (t: string) =>
    /[ou]ß$/.test(t) || (/iß$/.test(t) && !/eiß$|ieß$/.test(t)) ? `${t.slice(0, -1)}ss` : t;
  const fix = (s?: string | null) =>
    s ? s.split(" ").map((t) => word(ss ? t.replace(/ßt/g, "sst") : t)).join(" ") : s;
  return { ...w, v: { ...w.v, pr: fix(w.v.pr), pt: fix(w.v.pt), p2: fix(w.v.p2), pf: fix(w.v.pf) } };
}

export const WORDS = (raw as Word[]).map(modernizeVerb);
export const WORDS_BY_ID = new Map(WORDS.map((w) => [w.id, w]));

export function displayLemma(w: Word): string {
  return w.p === "noun" && w.a ? `${w.a} ${w.l}` : w.l;
}
