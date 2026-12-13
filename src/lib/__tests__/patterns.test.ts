import { describe, expect, it } from "vitest";
import { WORDS } from "../../data/vocab";
import { PATTERN_GROUPS, patternOf, pickPatternRound } from "../patterns";

const v = (l: string) => WORDS.find((w) => w.l === l && w.p === "verb")!;

describe("patternOf", () => {
  it.each([
    ["finden", "i–a–u"], ["trinken", "i–a–u"], ["helfen", "e–a–o"], ["sprechen", "e–a–o"],
    ["bleiben", "ei–ie–ie"], ["schreiben", "ei–ie–ie"], ["fliegen", "ie–o–o"], ["fahren", "a–u–a"],
    ["abfahren", "a–u–a"], ["laufen", "au–ie–au"], ["essen", "e–a–e"], ["sitzen", "i–a–e"], ["verlieren", "ie–o–o"],
  ])("%s → %s", (l, p) => {
    expect(patternOf(v(l))).toBe(p);
  });
  it.each(["spielen", "bringen", "kennen", "sein", "werden"])("%s desen dışı", (l) => {
    expect(patternOf(v(l))).toBeNull();
  });
});

describe("gruplar", () => {
  it("büyük gruplar var ve temel fiiller önde", () => {
    expect(PATTERN_GROUPS.length).toBeGreaterThan(15);
    const iau = PATTERN_GROUPS.find((g) => g.key === "i–a–u")!;
    expect(iau.examples.map((w) => w.l)).toEqual(expect.arrayContaining(["finden"]));
    expect(iau.examples.every((w) => !["stattfinden", "befinden", "erfinden"].includes(w.l))).toBe(true);
    expect(iau.examples.map((w) => w.l)).toEqual(["finden", "trinken", "singen"]);
    expect(PATTERN_GROUPS.every((g) => g.verbs.every((w) => w.l !== "scheißen"))).toBe(true);
  });
  it("tur tekrarsız ve sınırlı", () => {
    const g = PATTERN_GROUPS.find((g) => g.key === "e–a–o")!;
    const r = pickPatternRound(g, ["B2"], 8);
    expect(r).toHaveLength(8);
    expect(new Set(r.map((w) => w.id)).size).toBe(8);
  });
});
