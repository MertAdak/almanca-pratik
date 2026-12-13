import { WORDS, type Level, type Word } from "../data/vocab";
import { cardKey, dayKey, type QueueItem, type SrsState } from "./srs";

/** Präteritum ve Perfekt'i olan fiiller. */
export const VERBS = WORDS.filter((w) => w.p === "verb" && w.v?.pt && w.v?.pf && w.v?.p2);

/** Ayrılan ön ekli fiilde ("fuhr ab") kökü, değilse lemmanın kendisini döner. */
function baseVerb(w: Word): string {
  const parts = (w.v?.pt ?? "").split(" ");
  return parts.length === 2 && w.l.startsWith(parts[1]) ? w.l.slice(parts[1].length) : w.l;
}

/** Kurala uyan (zayıf) Präteritum: kök + -te; t/d ya da ünsüz+m/n ile biten kökte -ete. */
export function regularPreterite(w: Word): string {
  const base = baseVerb(w);
  const stem = /(el|er)n$/.test(base) ? base.slice(0, -1) : base.endsWith("en") ? base.slice(0, -2) : base.endsWith("n") ? base.slice(0, -1) : base;
  const needsE = /[td]$/.test(stem) || /[^aeiouäöülrhmn][mn]$/.test(stem);
  return `${stem}${needsE ? "e" : ""}te`;
}

/** Düzensiz (güçlü ya da karışık) fiil: Präteritum kurala uymuyor. */
export function isIrregular(w: Word): boolean {
  return (w.v?.pt ?? "").split(" ")[0] !== regularPreterite(w);
}

const norm = (s: string) =>
  s.trim().toLowerCase().replace(/\s+/g, " ").replace(/ß/g, "ss")
    .replace(/ae/g, "ä").replace(/oe/g, "ö").replace(/ue/g, "ü")
    .replace(/^(er|sie|es|man) /, "");

export interface FormCheck { ok: boolean; expected: string; hint?: string }

/** Kabul edilen Perfekt biçimleri: yardımcı fiil haben/sein ise ikisi de. */
export function perfectForms(w: Word): string[] {
  const p2 = w.v?.p2 ?? "";
  const aux = w.v?.aux ?? "haben";
  return [aux.includes("haben") ? `hat ${p2}` : null, aux.includes("sein") ? `ist ${p2}` : null].filter((x): x is string => !!x);
}

/** Yazılan Präteritum ve Perfekt'i (er/sie/es) kontrol eder; zamir yazmak isteğe bağlı. */
export function checkVerbForms(w: Word, pt: string, pf: string): { pt: FormCheck; pf: FormCheck } {
  const expectedPt = w.v?.pt ?? "";
  const pfs = perfectForms(w);
  const ptOk = norm(pt) === norm(expectedPt);
  const typedPf = norm(pf);
  const pfOk = pfs.some((f) => norm(f) === typedPf);
  let hint: string | undefined;
  if (!pfOk) {
    const p2 = norm(w.v?.p2 ?? "");
    const [aux, ...rest] = typedPf.split(" ");
    if (typedPf === p2) hint = "Yardımcı fiil eksik";
    else if (rest.join(" ") === p2 && (aux === "hat" || aux === "ist")) hint = `Yardımcı fiil: ${pfs.map((f) => f.split(" ")[0]).join(" / ")}`;
  }
  return { pt: { ok: ptOk, expected: expectedPt }, pf: { ok: pfOk, expected: pfs.join(" / "), hint } };
}

/** Günde açılan yeni fiil formu kartı sayısı. */
export const VERB_NEW_PER_DAY = 5;

export interface VerbPrefs { irregularOnly: boolean }
export const DEFAULT_VERB_PREFS: VerbPrefs = { irregularOnly: true };

export interface VerbQueueOpts { levels: Level[]; irregularOnly: boolean; newPerDay: number }

/**
 * Fiil formu kartları: vadesi gelenler (en eskisi önce), sonra günlük sınıra kadar yeni fiiller.
 * Yeni fiillerde anlamı zaten çalışılmış olanlar önce gelir.
 */
export function buildVerbQueue(state: SrsState, opts: VerbQueueOpts, now: Date = new Date(), verbs: Word[] = VERBS): QueueItem[] {
  const pool = verbs.filter((w) => opts.levels.includes(w.lv) && (!opts.irregularOnly || isIrregular(w)));
  const due: { w: Word; due: number }[] = [];
  const known: Word[] = [];
  const unknown: Word[] = [];
  for (const w of pool) {
    const c = state.cards[cardKey(w.id, "verb-forms")];
    if (c) { if (c.due <= now.getTime()) due.push({ w, due: c.due }); continue; }
    (state.cards[cardKey(w.id, "de-tr")] ? known : unknown).push(w);
  }
  due.sort((a, b) => a.due - b.due);
  const left = Math.max(0, opts.newPerDay - (state.verbIntroduced?.[dayKey(now)] ?? 0));
  return [
    ...due.map((d) => ({ word: d.w, dir: "verb-forms" as const, isNew: false })),
    ...[...known, ...unknown].slice(0, left).map((w) => ({ word: w, dir: "verb-forms" as const, isNew: true })),
  ];
}

/** haben mi sein mi? turu için yalnızca yardımcı fiili doğrulanmış (tahmin edilmemiş) fiiller. */
export const AUX_VERBS = VERBS.filter((w) => !w.v?.g && (w.v?.aux === "haben" || w.v?.aux === "sein"));
