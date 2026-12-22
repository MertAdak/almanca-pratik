// Sözlük: Almanca ya da Türkçe arama ve çalışma durumuna göre listeler.
import { WORDS, type Word } from "../data/vocab";
import { plain } from "./answer";
import { cardKey, type SrsState } from "./srs";

export type DictFilter = "all" | "studied" | "hard" | "wanted";

const de = (s: string) => plain(s.toLowerCase());
const tr = (s: string) => s.toLocaleLowerCase("tr");

/** 0: tam eşleşme, 1: başta, 2: içinde, null: yok. */
function rank(text: string, q: string): number | null {
  const i = text.indexOf(q);
  return i < 0 ? null : text === q ? 0 : i === 0 ? 1 : 2;
}

/** En iyi eşleşme önce; aynı derecede kısa kelime önce. Artikelle de aranabilir ("der Hund"). */
export function searchWords(query: string, words: Word[] = WORDS): Word[] {
  const q = query.trim();
  if (!q) return words;
  const qd = de(q).replace(/^(der|die|das) (?=\S)/, "");
  const qt = tr(q);
  const hits: { w: Word; r: number }[] = [];
  for (const w of words) {
    const rs = [rank(de(w.l), qd), ...w.tr.map((t) => rank(tr(t), qt))].filter((r) => r !== null);
    // Çekimli fiil formu da kelimeyi bulur: "ging" -> gehen.
    if (w.v && [w.v.pr, w.v.pt, w.v.p2].some((f) => f && de(f) === qd)) rs.push(0);
    if (rs.length) hits.push({ w, r: Math.min(...rs) });
  }
  return hits.sort((a, b) => a.r - b.r || a.w.l.length - b.w.l.length).map((h) => h.w);
}

/** Zor kelime: en az bir kez unutulmuş ya da FSRS zorluğu yüksek (10 üzerinden 7+). */
export function isHard(srs: SrsState, id: string): boolean {
  return (["de-tr", "tr-de"] as const).some((d) => {
    const c = srs.cards[cardKey(id, d)];
    return !!c && (c.lapses > 0 || c.difficulty >= 7);
  });
}

export function filterWords(srs: SrsState, filter: DictFilter, words: Word[] = WORDS): Word[] {
  if (filter === "all") return words;
  if (filter === "hard") return words.filter((w) => isHard(srs, w.id));
  if (filter === "studied") return words.filter((w) => srs.cards[cardKey(w.id, "de-tr")]);
  const wanted = new Set(srs.wanted);
  return words.filter((w) => wanted.has(w.id));
}
