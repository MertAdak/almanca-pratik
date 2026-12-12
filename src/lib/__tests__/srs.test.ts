import { describe, expect, it } from "vitest";
import { buildQueue, cardKey, dayKey, EMPTY_STATE, grade, levelProgress, Rating, streak } from "../srs";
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

  it("vadesi gelen kartları getirir, gelmeyenleri getirmez", () => {
    let s = grade(EMPTY_STATE, "w1", "de-tr", Rating.Easy, now);
    const due = s.cards[cardKey("w1", "de-tr")].due;
    expect(due).toBeGreaterThan(now.getTime());
    expect(buildQueue(s, ["A1"], 0, now, words)).toEqual([]);
    const later = new Date(due + 1000);
    const q = buildQueue(s, ["A1"], 0, later, words);
    expect(q.some((i) => i.word.id === "w1" && i.dir === "de-tr")).toBe(true);
    // DE→TR öğrenildikten sonra TR→DE kartı açılır, ama günlük limit 0 ise açılmaz
    expect(q.some((i) => i.dir === "tr-de")).toBe(false);
    expect(buildQueue(s, ["A1"], 1, later, words).some((i) => i.word.id === "w1" && i.dir === "tr-de")).toBe(true);
    s = grade(s, "w1", "tr-de", Rating.Good, later);
    expect(s.newIntroduced["2026-12-12"]).toBe(1);
  });

  it("günde en fazla newPerDay TR→DE kartı açar", () => {
    let s = EMPTY_STATE;
    for (const id of ["w1", "w2"]) s = grade(s, id, "de-tr", Rating.Easy, now);
    const later = new Date(Math.max(...Object.values(s.cards).map((c) => c.due)) + 1000);
    const reverse = (st: typeof s) =>
      buildQueue(st, ["A1"], 1, later, words).filter((i) => i.dir === "tr-de" && i.isNew);
    expect(reverse(s).length).toBe(1);
    s = grade(s, reverse(s)[0].word.id, "tr-de", Rating.Good, later);
    expect(s.reverseIntroduced?.[dayKey(later)]).toBe(1);
    expect(reverse(s).length).toBe(0);
  });

  it("ilerleme ve seri", () => {
    const s = grade(EMPTY_STATE, "w1", "de-tr", Rating.Easy, now);
    expect(levelProgress(s, words).A1).toEqual({ total: 2, learned: 1 });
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
