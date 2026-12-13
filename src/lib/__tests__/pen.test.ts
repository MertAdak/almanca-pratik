import { describe, expect, it } from "vitest";
import { penSegments } from "../pen";

const s = "Gestern die U-Boot hat der Schiff versenken.";
const fixes = [
  { wrong: "Gestern die U-Boot hat", fix: "Gestern hat das U-Boot" },
  { wrong: "der Schiff", fix: "das Schiff" },
  { wrong: "versenken", fix: "versenkt" },
  { wrong: "die U-Boot", fix: "das U-Boot" },
];

describe("penSegments", () => {
  it("iç içe düzeltmeyi atlar, sona eklemez", () => {
    const { segments, missing } = penSegments(s, fixes);
    expect(missing).toEqual([]);
    expect(segments.filter((x) => x.kind === "fix").map((x) => x.kind === "fix" && x.fix))
      .toEqual(["Gestern hat das U-Boot", "das Schiff", "versenkt"]);
    expect(segments[segments.length - 1]).toEqual({ kind: "text", text: "." });
  });
  it("düzeltmeleri cümledeki sıraya koyar", () => {
    const { segments } = penSegments("Ich habe der Antrag gestern abgeben.", [
      { wrong: "abgeben", fix: "abgegeben" },
      { wrong: "der", fix: "den" },
    ]);
    expect(segments.map((x) => (x.kind === "fix" ? `[${x.fix}]` : x.text)).join(""))
      .toBe("Ich habe [den] Antrag gestern [abgegeben].");
  });
  it("cümlede bulunamayanı missing olarak döner", () => {
    expect(penSegments("Das ist gut.", [{ wrong: "xyz", fix: "abc" }]).missing).toHaveLength(1);
  });
});
