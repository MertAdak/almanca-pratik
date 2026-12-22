import { describe, expect, it } from "vitest";
import { WORDS, type Word } from "../../data/vocab";
import { gapOf, gapOptions, orderOf } from "../sentences";

const word = (l: string, de: string, form?: string): Word => ({ id: l, l, lv: "A1", p: "noun", tr: ["x"], ex: [{ de, form }] });

describe("boşluk doldurma", () => {
  it("kelimeyi tam sözcük olarak boşaltır", () => {
    expect(gapOf(word("Haus", "Das Haus ist alt."))).toMatchObject({ before: "Das ", answer: "Haus", after: " ist alt." });
    expect(gapOf(word("Haus", "Das Hausboot ist alt."))).toBeNull();
    expect(gapOf(word("gehen", "Geht er heute?", "geht"))).toMatchObject({ before: "", answer: "Geht" });
  });
  it("4 farklı şık verir, doğru olan içindedir", () => {
    const w = WORDS.find((x) => x.lv === "B2" && x.p === "noun" && gapOf(x))!;
    const gap = gapOf(w)!;
    const options = gapOptions(w, gap, WORDS)!;
    expect(new Set(options.map((o) => o.toLowerCase())).size).toBe(4);
    expect(options).toContain(gap.answer);
  });
});

describe("cümle dizme", () => {
  it("son noktalamayı ayırır, çok kısa ve çift cümleleri atlar", () => {
    expect(orderOf(word("a", "Ich gehe heute nach Hause."))).toMatchObject({ tokens: ["Ich", "gehe", "heute", "nach", "Hause"], end: "." });
    expect(orderOf(word("a", "Er kommt."))).toBeNull();
    expect(orderOf(word("a", "Er kommt. Sie geht auch bald."))).toBeNull();
  });
});
