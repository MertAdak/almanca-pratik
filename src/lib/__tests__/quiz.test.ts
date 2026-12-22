import { describe, expect, it } from "vitest";
import { WORDS } from "../../data/vocab";
import { buildQuiz, choices, nextQueue, optionLabel, studiedWords } from "../quiz";
import { EMPTY_STATE } from "../srs";

const [a, b] = WORDS;

describe("test", () => {
  it("yalnızca kartı olan kelimeleri, zor olan önce verir", () => {
    const srs = { ...EMPTY_STATE, cards: { [`${a.id}|de-tr`]: { lapses: 0, stability: 9 }, [`${b.id}|de-tr`]: { lapses: 2, stability: 9 } } } as never;
    expect(studiedWords(srs, WORDS).map((w) => w.id)).toEqual([b.id, a.id]);
  });
  it("her kelimeyi üç aşamada sorar; yanlış bilinen geri gelir, zor aşaması öne geçmez", () => {
    const q = buildQuiz([a, b]);
    expect(q.map((x) => x.stage)).toEqual([0, 0, 1, 1, 2, 2]);
    const again = nextQueue(q, false);
    expect(again).toHaveLength(q.length);
    const mine = again.filter((x) => x.id === q[0].id).map((x) => x.stage);
    expect(mine).toEqual([0, 1, 2]);
    expect(nextQueue(q, true)).toHaveLength(q.length - 1);
  });
  it("tek kelime kaldığında yanlış cevap aynı soruyu tekrarlar", () => {
    expect(nextQueue([{ id: "x", stage: 2 }], false)).toEqual([{ id: "x", stage: 2 }]);
  });
  it("4 farklı şık verir", () => {
    for (const stage of [0, 1] as const) {
      const opts = choices(a, stage, WORDS);
      expect(opts).toContain(a);
      expect(new Set(opts.map((w) => optionLabel(w, stage))).size).toBe(4);
    }
  });
});
