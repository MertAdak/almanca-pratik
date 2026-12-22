import { describe, expect, it } from "vitest";
import extraJson from "../../data/vocab_extra.json";
import { mergeByLevel, relationsOf, WORDS, WORDS_BY_ID, type Word } from "../../data/vocab";

const extra = extraJson as Word[];

describe("ek kelimeler", () => {
  it("kimlikler benzersiz, biçimler tam", () => {
    expect(WORDS_BY_ID.size).toBe(WORDS.length);
    const bad = extra.filter((w) =>
      !w.tr.length || !w.ex?.length || w.id.includes("|") || (w.p === "noun" && !["der", "die", "das"].includes(w.a!)) ||
      (w.p === "verb" && !(w.v?.pr && w.v.pt && w.v.p2 && /^(hat|ist|hat\/ist) /.test(w.v.pf!))));
    expect(bad.map((w) => w.l)).toEqual([]);
  });

  it("örnekte belirtilen biçim cümlede geçer", () => {
    const bad = extra.flatMap((w) => w.ex!.filter((e) => !e.form!.split(/[\s.…]+/).every((t) => e.de.includes(t))).map((e) => `${w.l}: ${e.form}`));
    expect(bad).toEqual([]);
  });

  it("aynı seviyenin arasına serpiştirilir, hiçbir kelime kaybolmaz", () => {
    const w = (id: string, lv: Word["lv"]): Word => ({ id, l: id, lv, p: "other", tr: ["x"] });
    const out = mergeByLevel([w("a", "A1"), w("b", "B2"), w("c", "B2")], [w("x", "B2"), w("y", "C1")]);
    expect(out.map((v) => v.id)).toEqual(["a", "b", "x", "c", "y"]);
  });

  it("ablehnen'in zıddı annehmen", () => {
    const id = WORDS.find((v) => v.l === "ablehnen")!.id;
    expect(relationsOf(id).a.map((v) => v.word.l)).toContain("annehmen");
  });

  it("eş anlamlının Türkçesi bağlama uyar", () => {
    const id = WORDS.find((v) => v.l === "gehen")!.id;
    for (const r of relationsOf(id).s) expect(r.tr, r.word.l).not.toMatch(/^(kesmek|açılmak|işlemek)$/);
    // Kart başına bağ sayısı okunur kalır.
    for (const w of WORDS) expect(relationsOf(w.id).s.length).toBeLessThanOrEqual(3);
  });

  it("aşağılayıcı kelimeler listede yok", () => {
    expect(WORDS.some((v) => /^(ge)?türk(en|t)$/.test(v.l))).toBe(false);
  });
});
