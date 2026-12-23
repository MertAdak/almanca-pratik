import { describe, expect, it } from "vitest";
import { buildQueue, EMPTY_STATE, grade, levelProgress, Rating, streak } from "../srs";
import { WORDS, type Word } from "../../data/vocab";
import { buildUserMessage } from "../claude";

const now = new Date("2026-12-12T10:00:00");
const words: Word[] = [
  { id: "w1", l: "Haus", lv: "A1", p: "noun", a: "das", tr: ["ev"] },
  { id: "w2", l: "gehen", lv: "A1", p: "verb", tr: ["gitmek"] },
  { id: "w3", l: "Behörde", lv: "B2", p: "noun", a: "die", tr: ["resmi daire"] },
];

describe("vocab", () => {
  it("tüm seviyeleri yükler", () => {
    expect(WORDS.length).toBeGreaterThan(10000);
    expect(new Set(WORDS.map((w) => w.lv))).toEqual(new Set(["A1", "A2", "B1", "B2", "C1"]));
  });
});

describe("buildQueue", () => {
  it("sadece seçili seviyeden ve günlük limite kadar yeni kelime verir", () => {
    const q = buildQueue(EMPTY_STATE, ["A1"], 1, now, words);
    expect(q.map((i) => i.word.id)).toEqual(["w1"]);
    expect(buildQueue(EMPTY_STATE, ["B2"], 10, now, words).map((i) => i.word.id)).toEqual(["w3"]);
  });

  it("bugün tanıtılan yeni kelimeleri limitten düşer", () => {
    const s = grade(EMPTY_STATE, "w1", "de-tr", Rating.Good, now);
    expect(s.newIntroduced["2026-12-12"]).toBe(1);
    const q = buildQueue(s, ["A1"], 1, now, words);
    expect(q.filter((i) => i.isNew).length).toBe(0);
  });

  it("önceki günlerin kelimeleri gelmez; yarım kalan kart yalnızca aynı gün gelir", () => {
    let s = grade(EMPTY_STATE, "w1", "de-tr", Rating.Good, now);
    const ids = (st: typeof s, at: Date) => buildQueue(st, ["A1"], 0, at, words).map((i) => i.word.id);
    const nextWeek = new Date("2026-12-19T10:00:00");
    expect(ids(s, now)).toEqual([]);
    expect(ids(s, nextWeek)).toEqual([]);
    s = grade(s, "w1", "de-tr", Rating.Again, now);
    expect(ids(s, now)).toEqual(["w1"]);
    expect(ids(s, nextWeek)).toEqual([]);
    expect(s.newIntroduced["2026-12-12"]).toBe(1);
  });

  it("ilerleme ve seri", () => {
    const s = grade(EMPTY_STATE, "w1", "de-tr", Rating.Easy, now);
    expect(levelProgress(s, words).A1).toEqual({ total: 2, learned: 0 });
    const clean = { ...s, tests: { w1: { ...s.tests!.w1, clean: 3 } } };
    expect(levelProgress(clean, words).A1).toEqual({ total: 2, learned: 1 });
    expect(streak(s, now)).toBe(1);
  });
});

describe("claude prompt", () => {
  it("hedef kelimeyi artikeliyle ve görevi içerir", () => {
    const m = buildUserMessage(words[0], " Das Haus ist groß. ", "A1", "Soru cümlesi kur.");
    expect(m).toContain("das Haus (ev)");
    expect(m).toContain("Görev: Soru cümlesi kur.");
    expect(m).toContain("Öğrencinin cümlesi: Das Haus ist groß.");
  });
});
