import type { Word } from "../data/vocab";

export const ARTICLES = ["der", "die", "das"] as const;

export function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Klavyede olmayan harfler için Almanca'nın standart yazımı: ä=ae, ö=oe, ü=ue, ß=ss. */
export const plain = (s: string) => s.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");

/** "der/das" gibi çift artikelleri ayırır; geçersiz değerleri atar. */
export function articlesOf(w: Word): string[] {
  if (w.p !== "noun" || !w.a) return [];
  return w.a.split("/").map((a) => a.trim()).filter((a) => (ARTICLES as readonly string[]).includes(a));
}

/**
 * Lemmanın kabul edilen yazımları. Veri setinde "gern(e)", "(ab)fahren", "circa/ca.",
 * "Soße/Sauce" gibi kayıtlar var: parantezli kısım isteğe bağlı, "/" alternatif sayılır.
 */
export function lemmaVariants(lemma: string): string[] {
  const out = new Set<string>();
  const add = (s: string) => {
    const n = normalize(s.replace(/[()]/g, "").replace(/-+$/, "").replace(/^-+/, ""));
    if (n) out.add(n);
    // "Hausfrau/der Hausmann": alternatifin önündeki artikel cevabın parçası değil.
    const bare = n.replace(/^(der|die|das) /, "");
    if (bare) out.add(bare);
  };
  const forms = [lemma, lemma.replace(/\([^)]*\)?/g, "")];
  for (const f of forms) {
    add(f);
    for (const part of f.split("/")) add(part);
  }
  return [...out];
}

export interface Verdict { ok: boolean; msg: string }

/** TR→DE kartında yazılan cevabı değerlendirir; isimlerde artikel hatasını ayrıca söyler. */
export function judgeAnswer(typed: string, w: Word): Verdict {
  const t = plain(normalize(typed));
  const variants = lemmaVariants(w.l).map(plain);
  // ae/oe/ue/ss ile yazıldıysa doğru sayılır ama asıl yazılış gösterilir.
  const exact = lemmaVariants(w.l).some((v) => normalize(typed).endsWith(v));
  const right = exact ? "Doğru" : `Doğru (yazılışı: ${w.l})`;
  const arts = articlesOf(w);
  if (!arts.length) {
    return variants.includes(t) ? { ok: true, msg: right } : { ok: false, msg: `Senin cevabın: ${typed.trim()}` };
  }
  const m = t.match(/^(der|die|das)\s+(.*)$/);
  const art = m?.[1];
  const bare = m ? m[2] : t;
  if (!variants.includes(bare)) return { ok: false, msg: `Senin cevabın: ${typed.trim()}` };
  if (art && arts.includes(art)) return { ok: true, msg: right };
  const want = arts.join(" / ");
  return { ok: false, msg: art ? `Artikel yanlış: ${want}` : `Artikel eksik: ${want}` };
}
