import { describe, expect, it } from "vitest";
import data from "../../data/grammar.json";
import lessons from "../../data/grammar_lessons.json";
import type { Lesson } from "../../grammar/Grammar";

describe("gramer anlatımları", () => {
  it("her konunun anlatımı var, tablolar düzgün", () => {
    const all = lessons as Record<string, Lesson>;
    for (const t of data.topics) {
      const l = all[t.id];
      expect(l, t.id).toBeTruthy();
      expect(l.sections.length, t.id).toBeGreaterThanOrEqual(3);
      expect(l.mistakes.length, t.id).toBeGreaterThanOrEqual(2);
      for (const s of l.sections) for (const row of s.table) expect(row.length, `${t.id}: ${s.heading}`).toBe(s.table[0].length);
    }
  });
});
