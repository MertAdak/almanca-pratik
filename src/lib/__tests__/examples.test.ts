import { describe, expect, it } from "vitest";
import { WORDS, withExamples, type Word } from "../../data/vocab";

const w: Word = { id: "x1", l: "Karton", lv: "B2", p: "noun", a: "der", tr: ["karton"] };

describe("üretilen örnekler", () => {
  it("örneği olmayan kelimeye eklenir ve işaretlenir", () => {
    const r = withExamples(w, { x1: [{ de: "Ein stabiler Karton.", tr: "Sağlam bir karton.", form: "Karton" }] });
    expect(r.ex?.[0].tr).toBe("Sağlam bir karton.");
    expect(r.exGen).toBe(1);
  });
  it("orijinal örneği olan kelimeye üretilmiş örnek eklemez", () => {
    const has: Word = { ...w, ex: [{ de: "Alt.", en: "Old." }] };
    expect(withExamples(has, { x1: [{ de: "Yeni.", tr: "Yeni." }] }, {})).toBe(has);
  });
  it("orijinal örneklere Türkçe çeviri eklenir, İngilizce korunur", () => {
    const has: Word = { ...w, ex: [{ de: "Ab morgen.", en: "From tomorrow." }] };
    const r = withExamples(has, {}, { x1: ["Yarından itibaren."] });
    expect(r.ex?.[0]).toEqual({ de: "Ab morgen.", en: "From tomorrow.", tr: "Yarından itibaren." });
    expect(r.exTr).toBe(1);
  });
  it("çeviri sayısı tutmazsa dokunmaz", () => {
    const has: Word = { ...w, ex: [{ de: "A.", en: "A." }, { de: "B.", en: "B." }] };
    expect(withExamples(has, {}, { x1: ["Sadece bir."] })).toBe(has);
  });
  it("yüklenen üretilmiş örneklerde biçim cümlede geçiyor", () => {
    const gen = WORDS.filter((x) => x.exGen);
    // Boşluklu biçim ayrılan fiildir ("steht zu"); parçaları cümlede ayrı durur.
    for (const x of gen) for (const e of x.ex ?? []) expect(!!e.form && e.form.split(" ").every((p) => e.de.includes(p))).toBe(true);
  });

  it("bütün örnek cümlelerin Türkçe çevirisi var", () => {
    expect(WORDS.filter((x) => x.ex?.some((e) => !e.tr)).map((x) => x.l)).toEqual([]);
  });
});
