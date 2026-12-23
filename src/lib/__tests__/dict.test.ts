import { describe, expect, it } from "vitest";
import { Rating } from "ts-fsrs";
import type { Word } from "../../data/vocab";
import { filterWords, searchWords } from "../dict";
import { dayPlan } from "../plan";
import { recordQuiz, quizzesOn } from "../quiz";
import { buildQueue, EMPTY_STATE, grade, toggleWanted } from "../srs";

const w = (id: string, l: string, tr: string[], lv: Word["lv"] = "B2", more: Partial<Word> = {}): Word => ({ id, l, lv, p: "other", tr, ...more });
const words = [
  w("1", "Hündin", ["dişi köpek"]),
  w("2", "Hund", ["köpek"], "A1", { p: "noun", a: "der" }),
  w("3", "gehen", ["gitmek"], "A1", { p: "verb", v: { pr: "geht", pt: "ging", p2: "gegangen", pf: "ist gegangen", aux: "sein" } as Word["v"] }),
  w("4", "warm", ["ılık", "sıcak"]),
];
const ids = (ws: Word[]) => ws.map((x) => x.id);

describe("sözlük", () => {
  it("Almanca, Türkçe, artikelli, umlautsuz ve çekimli arar; tam eşleşme önce gelir", () => {
    expect(ids(searchWords("köpek", words))).toEqual(["2", "1"]);
    expect(ids(searchWords("der hund", words))).toEqual(["2"]);
    expect(ids(searchWords("huendin", words))).toEqual(["1"]);
    expect(ids(searchWords("ging", words))).toEqual(["3"]);
    expect(ids(searchWords("ILIK", words))).toEqual(["4"]);
  });

  it("eklenen kelime seviye ve sınırdan bağımsız başa gelir, puanlayınca kaybolmaz", () => {
    const s = toggleWanted(EMPTY_STATE, "3");
    expect(buildQueue(s, ["B2"], 1, new Date(), words).map((q) => q.word.id)).toEqual(["3"]);
    expect(buildQueue(s, ["B2"], 2, new Date(), words).map((q) => q.word.id)).toEqual(["3", "1"]);
    expect(buildQueue(s, ["B2"], 0, new Date(), words)).toHaveLength(1);
    const g = grade(s, "3", "de-tr", Rating.Again);
    expect(g.wanted).toEqual(["3"]);
    const later = new Date(Date.now() + 86400000);
    expect(buildQueue(g, ["B2"], 0, new Date(), words).map((q) => q.word.id)).toEqual(["3"]);
    expect(buildQueue(g, ["B2"], 0, later, words)).toEqual([]);
    expect(ids(filterWords(g, "studied", words))).toEqual(["3"]);
    expect(toggleWanted(s, "3").wanted).toEqual([]);
  });
});

describe("günlük planda test ve gramer", () => {
  const plan = (extra: Parameters<typeof dayPlan>[7]) => dayPlan([], [], 10, new Date(), 0, null, 0, extra);
  it("yalnızca yapılacak bir şey varsa görünür", () => {
    expect(plan({ testDue: 0 }).map((s) => s.id)).not.toContain("quiz");
    expect(plan({ testDue: 20, grammarDue: 2 }).map((s) => s.id)).toEqual(expect.arrayContaining(["quiz", "grammar"]));
    expect(plan({ testDue: 20, quizToday: 1 }).find((s) => s.id === "quiz")!.done).toBe(true);
  });
  it("biten test güne yazılır", () => {
    const m = new Map<string, string>();
    const kv = { get: (k: string) => m.get(k) ?? null, set: (k: string, v: string) => void m.set(k, v) } as Parameters<typeof recordQuiz>[1];
    recordQuiz("2026-01-01", kv);
    recordQuiz("2026-01-01", kv);
    expect(quizzesOn("2026-01-01", kv)).toBe(2);
  });
});
