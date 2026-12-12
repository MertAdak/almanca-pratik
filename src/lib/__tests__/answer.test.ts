import { describe, expect, it } from "vitest";
import { articlesOf, judgeAnswer, lemmaVariants } from "../answer";
import type { Word } from "../../data/vocab";

const noun = (l: string, a: string): Word => ({ id: "n", l, lv: "B2", p: "noun", a, tr: ["x"] });
const other = (l: string): Word => ({ id: "o", l, lv: "A1", p: "other", tr: ["x"] });

describe("lemmaVariants", () => {
  it("parantezli kısmı isteğe bağlı sayar", () => {
    expect(lemmaVariants("gern(e)")).toEqual(expect.arrayContaining(["gerne", "gern"]));
    expect(lemmaVariants("(ab)fahren")).toEqual(expect.arrayContaining(["abfahren", "fahren"]));
  });
  it("/ ile ayrılanları alternatif sayar", () => {
    expect(lemmaVariants("Soße/Sauce")).toEqual(expect.arrayContaining(["soße", "sauce"]));
    expect(lemmaVariants("Hausfrau/der Hausmann")).toContain("hausmann");
  });
});

describe("judgeAnswer", () => {
  it("doğru cevabı kabul eder, büyük/küçük harf ve boşluk önemsiz", () => {
    expect(judgeAnswer("  Die   substanz ", noun("Substanz", "die")).ok).toBe(true);
  });
  it("artikel eksik ve yanlışı ayırır", () => {
    expect(judgeAnswer("Substanz", noun("Substanz", "die")).msg).toBe("Artikel eksik: die");
    expect(judgeAnswer("der Substanz", noun("Substanz", "die")).msg).toBe("Artikel yanlış: die");
  });
  it("çift artikelli isimlerde ikisini de kabul eder", () => {
    expect(judgeAnswer("der Laptop", noun("Laptop", "der/das")).ok).toBe(true);
    expect(judgeAnswer("das Laptop", noun("Laptop", "der/das")).ok).toBe(true);
    expect(judgeAnswer("Laptop", noun("Laptop", "der/das")).msg).toBe("Artikel eksik: der / das");
  });
  it("isim olmayan kelimelerde varyantları kabul eder", () => {
    expect(judgeAnswer("gerne", other("gern(e)")).ok).toBe(true);
    expect(judgeAnswer("ca.", other("circa/ca.")).ok).toBe(true);
    expect(judgeAnswer("gehen", other("gern(e)")).ok).toBe(false);
  });
});

describe("articlesOf", () => {
  it("geçersiz artikel değerlerini atar", () => {
    expect(articlesOf(noun("X", "der/die"))).toEqual(["der", "die"]);
    expect(articlesOf(noun("X", "(Pl.)"))).toEqual([]);
  });
});
