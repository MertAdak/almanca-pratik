import { describe, expect, it } from "vitest";
import { cardKey, EMPTY_STATE, grade, markWeak, Rating } from "../srs";
import { loadGameStats, pickGameWords, recordRound } from "../../games/pick";
import { memoryKV } from "../storage";
import type { Word } from "../../data/vocab";

const now = new Date("2026-12-13T10:00:00");
const words: Word[] = Array.from({ length: 20 }, (_, i) => ({
  id: `w${i}`, l: `Wort${i}`, lv: i < 15 ? "B2" : "A1", p: "noun", a: "das", tr: [`kelime${i}`],
}));

describe("markWeak", () => {
  it("çalışılmış kartın vadesini şimdiye çeker, puanlamaz", () => {
    const s = grade(EMPTY_STATE, "w1", "de-tr", Rating.Easy, now);
    const later = new Date(now.getTime() + 60_000);
    const w = markWeak(s, "w1", later);
    expect(w.cards[cardKey("w1", "de-tr")].due).toBe(later.getTime());
    expect(w.cards[cardKey("w1", "de-tr")].reps).toBe(s.cards[cardKey("w1", "de-tr")].reps);
    expect(w.reviewsByDay).toEqual(s.reviewsByDay);
    expect(w.tests!.w1).toMatchObject({ hard: true, clean: 0, due: "2026-12-13" });
    expect(markWeak(w, "w1", later)).toBe(w);
  });
  it("hiç çalışılmamış kelimeye dokunmaz", () => {
    expect(markWeak(EMPTY_STATE, "w1", now)).toBe(EMPTY_STATE);
  });
});

describe("pickGameWords", () => {
  it("seçili seviyeden, tekrarsız ve istenen sayıda seçer", () => {
    const r = pickGameWords(EMPTY_STATE, ["B2"], 6, undefined, Math.random, words);
    expect(r).toHaveLength(6);
    expect(new Set(r.map((w) => w.id)).size).toBe(6);
    expect(r.every((w) => w.lv === "B2")).toBe(true);
  });
  it("çok unutulan kelimeyi öne alır", () => {
    let s = EMPTY_STATE;
    s = grade(s, "w3", "de-tr", Rating.Good, now);
    s = { ...s, cards: { ...s.cards, [cardKey("w3", "de-tr")]: { ...s.cards[cardKey("w3", "de-tr")], lapses: 5 } } };
    for (let i = 0; i < 20; i++) {
      expect(pickGameWords(s, ["B2"], 2, undefined, Math.random, words).some((w) => w.id === "w3")).toBe(true);
    }
  });
});

describe("recordRound", () => {
  it("rekoru doğru yönde tutar ve günü sayar", () => {
    const kv = memoryKV();
    expect(recordRound("match", 40, true, kv, now)).toBe(true);
    expect(recordRound("match", 55, true, kv, now)).toBe(false);
    expect(recordRound("rain", 12, false, kv, now)).toBe(true);
    expect(recordRound("rain", 8, false, kv, now)).toBe(false);
    const s = loadGameStats(kv);
    expect(s.best).toEqual({ match: 40, rain: 12 });
    expect(s.playedDays["2026-12-13"]).toBe(4);
  });
});
