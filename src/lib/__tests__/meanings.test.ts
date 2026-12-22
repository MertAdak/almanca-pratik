import { describe, expect, it } from "vitest";
import { WORDS } from "../../data/vocab";
import { setMeaning } from "../meanings";
import { exportAll, type KV } from "../storage";

const memory = (): KV => {
  const m = new Map<string, string>();
  return { get: (k) => m.get(k) ?? null, set: (k, v) => void m.set(k, v) } as KV;
};

describe("anlam düzeltme", () => {
  it("yeni anlamı işler, yedeğe yazar, boş metinle geri alır", () => {
    const kv = memory();
    const w = WORDS[0];
    const before = w.tr;
    setMeaning(w, " bir , iki ", kv);
    expect(w.tr).toEqual(["bir", "iki"]);
    expect(exportAll(kv)).toContain("iki");
    setMeaning(w, "", kv);
    expect(w.tr).toEqual(before);
  });
});
