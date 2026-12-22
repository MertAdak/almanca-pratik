import { describe, expect, it } from "vitest";
import { applyWiktionary, WORDS, type Word } from "../../data/vocab";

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
