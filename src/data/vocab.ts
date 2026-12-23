import raw from "./vocab.json";
// Sık geçtiği hâlde ilk veri setinde olmayan kelimeler: scripts/gen_vocab.mjs (biçimler Wiktionary, anlam ve örnekler Claude).
import extraWords from "./vocab_extra.json";
// Eş/zıt anlamlılar ve kelime ailesi: scripts/build_relations.mjs (Wiktionary, CC BY-SA).
import relations from "./relations.json";
// Bağlama uyan Türkçe karşılıklar: scripts/gen_relation_glosses.mjs (Claude).
import relationGlosses from "./relation_glosses.json";
// Veri setinde eksik olan fiil formları; vocab.json yeniden üretilse de korunur.
import verbFixes from "./verb_fixes.json";
// Kaynakta yanlış olan artikeller (der Friseurin, der Rentier): Almanca Wiktionary ve kelimenin anlamıyla karşılaştırıldı.
import articleFixes from "./article_fixes.json";
// Wiktionary ile doğrulanan anlamlar ve haben/sein: scripts/verify_wiktionary.mjs (CC BY-SA).
import wiktionary from "./wiktionary_fixes.json";
// Wiktionary ile uyuşmayan anlamların Claude ile yapılan incelemesi: scripts/review_meanings.mjs.
import reviewed from "./meaning_review.json";
// Veri setinde örneği olmayan kelimelerin cümleleri: scripts/gen_examples.mjs ile Claude (Pro) kullanılarak üretildi.
import generated from "./examples.json";
// A1–B1 örneklerinin Türkçe çevirileri: scripts/translate_examples.mjs ile Claude (Pro) kullanılarak yapıldı.
import translated from "./examples_tr.json";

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

export interface Example { de: string; en?: string; tr?: string; form?: string }

export interface Word {
  id: string;
  l: string; // lemma
  lv: Level;
  p: "noun" | "verb" | "other";
  tr: string[];
  a?: "der" | "die" | "das" | string;
  pl?: string;
  v?: VerbForms;
  /** Örnek cümle; en: İngilizce (orijinal veri), tr: Türkçe (üretilen), form: kelimenin cümlede geçtiği biçim. */
  ex?: Example[];
  /** Örnekler Claude ile üretildi. */
  exGen?: 1;
  /** Örneklerin Türkçe çevirisi Claude ile yapıldı (A1–B1). */
  exTr?: 1;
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
  // "aus" + "schließen" gibi birleşimlerdeki ss sayılmaz (schließt aus, stößt aus).
  const ss = w.l.replace(/aus(?=s)/, "").includes("ss");
  // Kelime sonunda kısa o/u/i'den sonra ß → ss (schloß → schloss, muß → muss, riß → riss);
  // ie/ei sonrası (ließ, weiß) ve a sonrası (aß, saß) uzun ünlüdür, ß kalır.
  const word = (t: string) =>
    /[ou]ß$/.test(t) || (/iß$/.test(t) && !/eiß$|ieß$/.test(t)) ? `${t.slice(0, -1)}ss` : t;
  const fix = (s?: string | null) =>
    s ? s.split(" ").map((t) => word(ss ? t.replace(/ßt/g, "sst") : t)).join(" ") : s;
  return { ...w, v: { ...w.v, pr: fix(w.v.pr), pt: fix(w.v.pt), p2: fix(w.v.p2), pf: fix(w.v.pf) } };
}

const GENERATED = generated as Record<string, Example[]>;
const TRANSLATED = translated as Record<string, string[]>;

/** Örneği olmayan kelimeye üretilmiş örnekleri, örneği olana Türkçe çevirileri ekler. */
export function withExamples(
  w: Word,
  extra: Record<string, Example[]> = GENERATED,
  trs: Record<string, string[]> = TRANSLATED,
): Word {
  const ex = extra[w.id];
  if (!w.ex?.length) return ex?.length ? { ...w, ex, exGen: 1 } : w;
  const tr = trs[w.id];
  if (!tr?.length || tr.length !== w.ex.length) return w;
  return { ...w, ex: w.ex.map((e, i) => ({ ...e, tr: tr[i] })), exTr: 1 };
}

const VERB_FIXES = verbFixes as Record<string, VerbForms>;
const fixVerb = (w: Word): Word => (VERB_FIXES[w.id] ? { ...w, v: VERB_FIXES[w.id] } : w);

const ARTICLE_FIXES = articleFixes as Record<string, { a: string | null; l?: string; pl?: string }>;
/** a null: kelime artikelsiz kullanılır (Jura). */
const fixArticle = (w: Word): Word => {
  const fix = ARTICLE_FIXES[w.id];
  return fix ? { ...w, l: fix.l ?? w.l, pl: fix.pl ?? w.pl, a: fix.a ?? undefined } : w;
};

const WIKTIONARY = wiktionary as Record<string, { tr?: string[]; v?: Pick<VerbForms, "aux" | "pf"> }>;
const REVIEWED = reviewed as Record<string, string[]>;
/** Anlamı yazar ve "doğrulanmadı" işaretini kaldırır; doğrulanan yardımcı fiil artık tahmin sayılmaz. */
export function applyWiktionary(w: Word, fix = WIKTIONARY[w.id]): Word {
  if (!fix) return w;
  const out = { ...w };
  if (fix.tr) { out.tr = fix.tr; delete out.u; }
  if (fix.v && w.v) out.v = { ...w.v, ...fix.v, g: false };
  return out;
}

/** Ek kelimeleri kendi seviyelerine birer birer serpiştirir; sona eklenseler aylarca sıra gelmezdi. */
export function mergeByLevel(base: Word[], extra: Word[]): Word[] {
  const wait = new Map<string, Word[]>();
  for (const w of extra) wait.set(w.lv, [...(wait.get(w.lv) ?? []), w]);
  const out: Word[] = [];
  for (const w of base) {
    out.push(w);
    const next = wait.get(w.lv)?.shift();
    if (next) out.push(next);
  }
  return [...out, ...[...wait.values()].flat()];
}

/** Listeden çıkarılan kelimeler (aşağılayıcı kullanım); vocab.json yeniden üretilse de geri gelmez. */
const EXCLUDED = new Set(["türken"]);

export const WORDS = mergeByLevel(raw as Word[], extraWords as Word[]).filter((w) => !EXCLUDED.has(w.l)).map(fixVerb).map(fixArticle).map((w) => applyWiktionary(w))
  .map((w) => applyWiktionary(w, REVIEWED[w.id] ? { tr: REVIEWED[w.id] } : undefined)).map(modernizeVerb).map((w) => withExamples(w));
export const WORDS_BY_ID = new Map(WORDS.map((w) => [w.id, w]));

/** Bağlı kelime ve bu bağdaki anlamına uyan Türkçe karşılığı. */
export interface Related { word: Word; tr: string }

/** Kelimenin eş anlamlıları (s), zıtları (a) ve ailesi (f); hepsi uygulamadaki kelimeler. Yanıltıcı bulunan bağlar gizlenir. */
export function relationsOf(id: string): { s: Related[]; a: Related[]; f: Related[] } {
  const r = (relations as Record<string, { s?: string[]; a?: string[]; f?: string[] }>)[id] ?? {};
  const gloss = (relationGlosses as Record<string, Record<string, string>>)[id] ?? {};
  const own = WORDS_BY_ID.get(id)?.tr ?? [];
  const get = (ids: string[] = [], shared = false) => ids.flatMap((i): Related[] => {
    const word = WORDS_BY_ID.get(i);
    if (!word || gloss[i] === "") return [];
    return [{ word, tr: gloss[i] ?? (shared ? word.tr.find((t) => own.includes(t)) : undefined) ?? word.tr[0] }];
  });
  return { s: get(r.s, true), a: get(r.a), f: get(r.f) };
}

export function displayLemma(w: Word): string {
  return w.p === "noun" && w.a ? `${w.a} ${w.l}` : w.l;
}
