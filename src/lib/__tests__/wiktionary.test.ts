import { describe, expect, it } from "vitest";
import { applyWiktionary, displayLemma, WORDS, WORDS_BY_ID, type Word } from "../../data/vocab";

describe("Wiktionary düzeltmeleri", () => {
  it("anlamı ve yardımcı fiili işler, işaretleri kaldırır", () => {
    const w: Word = { id: "x", l: "x", lv: "B2", p: "verb", tr: ["a"], u: 1, v: { aux: "haben", pf: "hat x", g: true } };
    const out = applyWiktionary(w, { tr: ["b"], v: { aux: "sein", pf: "ist x" } });
    expect(out).toMatchObject({ tr: ["b"], v: { aux: "sein", pf: "ist x", g: false } });
    expect(out.u).toBeUndefined();
  });
  it("yardımcı fiil ile Perfekt cümlesi çelişmez", () => {
    for (const w of WORDS) if (w.v?.pf?.startsWith("ist/ist")) throw new Error(w.l);
    for (const w of WORDS.filter((x) => x.v?.g === false && x.v.pf)) {
      if (w.v!.aux === "sein") expect(w.v!.pf, w.l).not.toMatch(/^hat[ /]/);
      if (w.v!.aux === "haben") expect(w.v!.pf, w.l).not.toMatch(/^ist[ /]/);
    }
    expect(WORDS.find((w) => w.l === "einbrechen")?.v?.pf).toBe("ist eingebrochen");
  });
});

describe("artikeller", () => {
  it("kadın biçimleri (-in / -innen) her zaman die alır", () => {
    const wrong = WORDS.filter((w) => w.p === "noun" && w.l.endsWith("in") && w.pl?.endsWith("innen") && w.a !== "die");
    expect(wrong.map(displayLemma)).toEqual([]);
  });
  it("-ung, -heit, -keit, -schaft die; -chen ve -lein das alır", () => {
    const one = (re: RegExp, a: string) => WORDS.filter((w) => w.p === "noun" && re.test(w.l) && w.a !== a).map(displayLemma);
    // Tek heceli kökler ek değildir: Sprung, Schwung, Dung; Kuchen, Knochen gibi -chen ile bitenler der alır.
    expect(one(/(?<!spr|schw|dr|^d)ung$|heit$|keit$|.schaft$/i, "die")).toEqual([]);
    expect(one(/(mäd|märch|bröt|päck|kanin|häus|bröd)chen$|lein$/i, "das")).toEqual([]);
  });
  it("düzeltilen kelimeler doğru artikelle gelir", () => {
    const show = (id: string) => displayLemma(WORDS_BY_ID.get(id)!);
    expect(["de-01779", "de-02470", "de-02484", "de-02690", "de-04781", "de-08775", "w-Jura-noun"].map(show))
      .toEqual(["die Friseurin", "die Schülerin", "die Sekretärin", "der Tropfen", "das Ass", "das Rentier", "Jura"]);
  });
});
