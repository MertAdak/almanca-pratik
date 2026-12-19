import { describe, expect, it } from "vitest";
import { wordDiff } from "../diff";

describe("wordDiff", () => {
  it("noktalama, büyük/küçük harf, ß/ss ve ae önemsiz", () => {
    expect(wordDiff("wir assen gestern zu hause", "Wir aßen gestern zu Hause.").ok).toBe(true);
    expect(wordDiff("der Baer", "der Bär").ok).toBe(true);
  });
  it("yanlış, eksik ve fazla kelimeyi ayırır", () => {
    const { parts, ok } = wordDiff("Ich habe den Schlüssel abgeben heute", "Ich habe den Schlüssel abgegeben.");
    expect(ok).toBe(false);
    expect(parts).toEqual([
      { kind: "ok", text: "Ich" }, { kind: "ok", text: "habe" }, { kind: "ok", text: "den" }, { kind: "ok", text: "Schlüssel" },
      { kind: "wrong", typed: "abgeben", expected: "abgegeben." },
      { kind: "extra", typed: "heute" },
    ]);
    expect(wordDiff("Das Haus", "Das große Haus").parts[1]).toEqual({ kind: "missing", expected: "große" });
  });
  it("hiç eşleşme yoksa kelimeleri sırayla karşılaştırır", () => {
    expect(wordDiff("das ist falsch", "die Quarantäne").parts).toEqual([
      { kind: "wrong", typed: "das", expected: "die" },
      { kind: "wrong", typed: "ist", expected: "Quarantäne" },
      { kind: "extra", typed: "falsch" },
    ]);
  });
});
