import { describe, expect, it } from "vitest";
import { judgeAnswer } from "../answer";
import type { Word } from "../../data/vocab";

const w: Word = { id: "x", l: "unauffällig", lv: "B2", p: "other", tr: ["göze çarpmayan"] };

describe("umlaut yazımı", () => {
  it("ae yazımını kabul edip asıl yazılışı gösterir, yazım hatasını etmez", () => {
    expect(judgeAnswer("unauffaellig", w)).toEqual({ ok: true, msg: "Doğru (yazılışı: unauffällig)" });
    expect(judgeAnswer("Unauffällig", w)).toEqual({ ok: true, msg: "Doğru" });
    expect(judgeAnswer("unaufaellig", w).ok).toBe(false);
  });
});
