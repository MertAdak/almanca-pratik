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

export const WORDS = raw as Word[];
export const WORDS_BY_ID = new Map(WORDS.map((w) => [w.id, w]));

export function displayLemma(w: Word): string {
  return w.p === "noun" && w.a ? `${w.a} ${w.l}` : w.l;
}
