import { describe, expect, it } from "vitest";
import { penLine, penSegments, type PenSegment } from "../pen";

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

/** [çizilen>yazılan] gösterimi. */
const show = (segs: PenSegment[]) => segs.map((x) => (x.kind === "text" ? x.text : `[${x.wrong}>${x.fix}]`)).join("");
const result = (segs: PenSegment[]) => segs.map((x) => (x.kind === "text" ? x.text : x.fix)).join("").replace(/\s+/g, " ").replace(/ ([.!?])/g, "$1");

describe("penLine", () => {
  const sentence = "Ich musste seine Einladung absagen weil ich hatta weder Lust noch Zeit.";
  const corrected = "Ich musste seine Einladung absagen, weil ich weder Lust noch Zeit hatte.";
  it("çakışan kelime sırası düzeltmesini de çizer: fiil sona gider", () => {
    const { segments, missing } = penLine(sentence, [
      { wrong: "absagen weil", fix: "absagen, weil" },
      { wrong: "hatta", fix: "hatte" },
      { wrong: "weil ich hatta weder Lust noch Zeit", fix: "weil ich weder Lust noch Zeit hatte" },
    ], corrected);
    expect(missing).toEqual([]);
    expect(show(segments)).toBe("Ich musste seine Einladung [absagen>absagen,] weil ich [hatta>] weder Lust noch Zeit [>hatte].");
    expect(result(segments)).toBe(corrected);
  });
  it("düzeltmeler tutuyorsa olduğu gibi kalır; eksik nokta fark sayılmaz", () => {
    const { segments } = penLine("Ich habe der Antrag abgeben", [{ wrong: "der", fix: "den" }, { wrong: "abgeben", fix: "abgegeben" }], "Ich habe den Antrag abgegeben.");
    expect(show(segments)).toBe("Ich habe [der>den] Antrag [abgeben>abgegeben]");
  });
  it("yeri bulunamayan düzeltmede farkı düzeltilmiş cümleden çizer", () => {
    expect(show(penLine("Das ist mein Haus gut.", [{ wrong: "xyz", fix: "abc" }], "Mein Haus ist gut.").segments)).toContain("gut");
    expect(result(penLine("Gestern ich bin gegangen.", [{ wrong: "ich gegangen", fix: "x" }], "Gestern bin ich gegangen.").segments)).toBe("Gestern bin ich gegangen.");
  });
  it("corrected yoksa ya da cümleyle aynıysa düzeltme listesi çizilir", () => {
    expect(show(penLine("der Haus", [{ wrong: "der", fix: "das" }]).segments)).toBe("[der>das] Haus");
    expect(show(penLine("der Haus", [{ wrong: "der", fix: "das" }], "der Haus.").segments)).toBe("[der>das] Haus");
  });
});
