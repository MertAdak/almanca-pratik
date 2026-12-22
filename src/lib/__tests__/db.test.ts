import { describe, expect, it } from "vitest";
import { planImport } from "../db";

describe("SQLite'a taşıma", () => {
  const local: [string, string][] = [
    ["ap.v1.srs", "{}"],
    ["ap.v1.xp", "{}"],
    ["ap.v1.apiKey", "gizli"],
    ["ap.v1.settings", '{"newPerDay":5,"apiKey":"gizli"}'],
    ["baska", "x"],
  ];
  it("var olan kaydı ezmez, anahtarı taşımaz", () => {
    expect(planImport(local, new Set(["ap.v1.xp"]))).toEqual([
      ["ap.v1.srs", "{}"],
      ["ap.v1.settings", '{"newPerDay":5}'],
    ]);
  });
});
