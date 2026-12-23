import { WORDS, type Level, type Word } from "../data/vocab";
import { cardKey, dayKey, type QueueItem, type SrsState } from "./srs";

/** Präteritum ve Perfekt'i olan fiiller. */
export const VERBS = WORDS.filter((w) => w.p === "verb" && w.v?.pt && w.v?.pf && w.v?.p2);

/** Ayrılan ön ekli fiilde ("fuhr ab") kökü, değilse lemmanın kendisini döner. */
function baseVerb(w: Word): string {
  // "(aus)tauschen", "(an-)/(aus)ziehen", "spazieren gehen" gibi lemmalarda çekilen fiil son kelimedir.
  const last = w.l.replace(/\([^)]*\)/g, "").trim().split(/[ /]/).pop()!;
  // "stellte wieder her" → wiederher + stellen
  const particle = (w.v?.pt ?? "").split(" ").slice(1).join("").toLowerCase();
  return particle && last.startsWith(particle) && last !== particle ? last.slice(particle.length) : last;
}

/** Kurala uyan (zayıf) Präteritum: kök + -te; t/d ya da ünsüz+m/n ile biten kökte -ete. */
export function regularPreterite(w: Word): string {
  const base = baseVerb(w);
  const stem = /(el|er)n$/.test(base) ? base.slice(0, -1) : base.endsWith("en") ? base.slice(0, -2) : base.endsWith("n") ? base.slice(0, -1) : base;
  // rechnen → rechnete; wohnen → wohnte (h ünlüyü uzatır, ch ünsüzdür).
  const needsE = /[td]$/.test(stem) || /([^aeiouäöülrhmn]|ch)[mn]$/.test(stem);
  return `${stem}${needsE ? "e" : ""}te`;
}

/** Düzensiz (güçlü ya da karışık) fiil: Präteritum kurala uymuyor. */
export function isIrregular(w: Word): boolean {
  return (w.v?.pt ?? "").split(" ")[0] !== regularPreterite(w);
}

const norm = (s: string) =>
  s.trim().toLowerCase().replace(/\s+/g, " ").replace(/ß/g, "ss")
    .replace(/ae/g, "ä").replace(/oe/g, "ö").replace(/ue/g, "ü")
    .replace(/^(ich|du|er|sie|es|wir|ihr|man) /, "");

/** Kişiler; çekim dizilerindeki sıra budur. */
export const PERSONS = ["ich", "du", "er/sie/es", "wir", "ihr", "sie/Sie"] as const;
export type Person = 0 | 1 | 2 | 3 | 4 | 5;
export const ER: Person = 2;

/**
 * Präteritum'un kişiye göre kabul edilen biçimleri; veri setindeki 3. tekil biçimden kuralla üretilir.
 * -e ile biten (zayıf: spielte, wurde): -st, -n, -t. Güçlü (ging): ich/er eksiz; du -st, wir/sie -en, ihr -t;
 * kökü t/d ile bitende du -est (fandest; fandst da kabul) ve ihr -et (fandet); s/ß/z ile bitende du -est (aßest).
 * Ayrılan ön ek sona kalır: fuhr ab → fuhren ab.
 */
export function preteriteFor(w: Word, person: Person): string[] {
  const [t, ...particle] = (w.v?.pt ?? "").split(" ");
  const tail = particle.length ? ` ${particle.join(" ")}` : "";
  let forms: string[];
  if (t.endsWith("e")) {
    forms = [[t], [`${t}st`], [t], [`${t}n`], [`${t}t`], [`${t}n`]][person];
  } else {
    const td = /[td]$/.test(t);
    const sz = /[sßxz]$/.test(t);
    forms = [
      [t],
      td ? [`${t}est`, `${t}st`] : sz ? [`${t}est`] : [`${t}st`],
      [t],
      [`${t}en`],
      [td ? `${t}et` : `${t}t`],
      [`${t}en`],
    ][person];
  }
  return forms.map((f) => f + tail);
}

/** Yalnızca 3. kişide kullanılan fiiller: es regnet; es geschieht, sie geschehen. */
const WEATHER = new Set(["regnen", "hageln", "schneien", "nieseln", "weihnachten"]);
const THIRD_ONLY = new Set(["ereignen", "geschehen", "hallen", "erfolgen", "beruhen", "schiefgehen", "vorfallen", "verheilen", "bevorstehen",
  "vorliegen", "klumpen", "fasern", "fehlschlagen", "anbelangen", "zutreffen", "bewölken", "verrosten", "zusammengehören"]);
/** Çekim tablosunda gösterilecek kişiler. */
export const personsOf = (w: Word): Person[] => (WEATHER.has(w.l) ? [2] : THIRD_ONLY.has(w.l) ? [2, 5] : [0, 1, 2, 3, 4, 5]);

/** Kurala uymayan Präsens: ich, du, er/sie/es, wir, ihr, sie/Sie. */
const PRESENT_SPECIAL: Record<string, string[]> = {
  sein: ["bin", "bist", "ist", "sind", "seid", "sind"],
  werden: ["werde", "wirst", "wird", "werden", "werdet", "werden"],
};

/**
 * Präsens'in altı kişisi. er/sie/es veri setinden gelir; du ondan (fährt → fährst), öbürleri mastardan üretilir.
 * Veri setinde Präsens yoksa null.
 */
export function presentForms(w: Word): string[] | null {
  const [er, ...particle] = (w.v?.pr ?? "").split(" ");
  if (!er) return null;
  const tail = particle.length ? ` ${particle.join(" ")}` : "";
  const base = er === "ist" ? "sein" : baseVerb(w); // "dabei" (sein) lemmada fiilsiz
  const forms = PRESENT_SPECIAL[base] ?? (() => {
    const short = /(el|er)n$/.test(base); // handeln, wandern
    const stem = short || !base.endsWith("en") ? base.slice(0, -1) : base.slice(0, -2);
    const needsE = !short && (/[td]$/.test(stem) || er.endsWith("et")); // ihr arbeitet, rechnet, haltet
    // Modal fiiller ve wissen: ich ile er aynı (kann, weiß).
    const ich = !er.endsWith("t") ? er : base.endsWith("eln") ? `${stem.slice(0, -2)}le` : `${stem}e`;
    // hält, rät, tritt: t köke aittir, düşmez.
    const root = !er.endsWith("t") || (/t$/.test(stem) && !er.endsWith("et")) ? er : er.slice(0, -1);
    const du = /[sßxz]$/.test(root) ? `${root}t` : `${root}st`;
    return [ich, du, er, base, `${stem}${needsE ? "e" : ""}t`, base];
  })();
  return forms.map((f) => f + tail);
}

const AUX_FORMS = {
  haben: ["habe", "hast", "hat", "haben", "habt", "haben"],
  sein: ["bin", "bist", "ist", "sind", "seid", "sind"],
} as const;

export interface FormCheck { ok: boolean; expected: string; hint?: string }

/** Kabul edilen Perfekt biçimleri (kişiye göre); yardımcı fiil haben/sein ise ikisi de. */
export function perfectForms(w: Word, person: Person = ER): string[] {
  const p2 = w.v?.p2 ?? "";
  const aux = w.v?.aux ?? "haben";
  return (["haben", "sein"] as const).filter((a) => aux.includes(a)).map((a) => `${AUX_FORMS[a][person]} ${p2}`);
}

/** Tek bir kişinin Präteritum'unu kontrol eder. */
export function checkPreterite(w: Word, person: Person, typed: string): FormCheck {
  const accepted = preteriteFor(w, person);
  return { ok: accepted.some((f) => norm(f) === norm(typed)), expected: accepted[0] };
}

/** Yazılan Präteritum ve Perfekt'i verilen kişi için kontrol eder; zamir yazmak isteğe bağlı. */
export function checkVerbForms(w: Word, pt: string, pf: string, person: Person = ER): { pt: FormCheck; pf: FormCheck } {
  const pfs = perfectForms(w, person);
  const typedPf = norm(pf);
  const pfOk = pfs.some((f) => norm(f) === typedPf);
  let hint: string | undefined;
  if (!pfOk) {
    const p2 = norm(w.v?.p2 ?? "");
    const [aux, ...rest] = typedPf.split(" ");
    const right = pfs.map((f) => f.split(" ")[0]);
    const anyAux = [...AUX_FORMS.haben, ...AUX_FORMS.sein] as string[];
    if (typedPf === p2) hint = "Yardımcı fiil eksik";
    else if (rest.join(" ") === p2 && anyAux.includes(aux)) {
      const sameFamily = (w.v?.aux ?? "haben").split("/").some((a) => (AUX_FORMS[a as "haben" | "sein"] as readonly string[]).includes(aux));
      hint = sameFamily ? `Yardımcı fiilin çekimi: ${right.join(" / ")}` : `Yardımcı fiil: ${right.join(" / ")}`;
    }
  }
  return { pt: checkPreterite(w, person, pt), pf: { ok: pfOk, expected: pfs.join(" / "), hint } };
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
export const AUX_VERBS = VERBS.filter((w) => !w.v?.g && !/ |^dabei$/.test(w.l) && (w.v?.aux === "haben" || w.v?.aux === "sein"));

const MODALS = /\b(muss|musst|müssen|müsst|kann|kannst|können|könnt|soll|sollst|sollen|sollt|will|willst|wollen|wollt|darf|darfst|dürfen|dürft|möchte|möchtest|möchten|möchtet|mag|magst|mögen)\b/i;
const PAST = /\b(hat|habe|hast|haben|habt|ist|bin|bist|sind|seid|war|waren|wurde|wurden|hatte|hatten)\b/i;

/**
 * Cümle dönüştürme için Präsens örnek cümlesi: fiilin Präsens çekimi (ayrılan ön ekiyle) cümlede geçer,
 * modal fiil ve geçmiş zaman yardımcısı yoktur. Uygun cümle yoksa null.
 */
export function presentSentence(w: Word): string | null {
  const [stem, ...particle] = (w.v?.pr ?? "").split(" ");
  if (!stem || !w.ex?.length) return null;
  const forms = new Set([stem, w.l]); // er-çekimi ve mastar/çoğul (wir/sie fahren)
  const stemRe = new RegExp(`(^|[^\\p{L}])(${[...forms].join("|")})([^\\p{L}]|$)`, "u");
  for (const e of w.ex) {
    const s = e.de;
    if (MODALS.test(s) || PAST.test(s) || !stemRe.test(s)) continue;
    if (particle.length && !new RegExp(`\\b${particle.join(" ")}[.!?,]?$|\\b${particle.join(" ")}\\b`, "u").test(s)) continue;
    // Ayrılmayan fiilde mastar hâli Präsens çoğul olabilir; "zu" ile mastar kullanımı hariç.
    if (!s.includes(stem) && new RegExp(`\\bzu ${w.l}\\b`).test(s)) continue;
    return s;
  }
  return null;
}
