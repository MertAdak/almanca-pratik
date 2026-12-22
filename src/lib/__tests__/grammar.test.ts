import { describe, expect, it } from "vitest";
import data from "../../data/grammar.json";
import { answerGrammar, dueGrammar, suggestTopic } from "../grammar";
import { EMPTY_STATE } from "../srs";

const now = new Date("2026-12-22T10:00:00");
const later = new Date("2026-12-23T10:00:00");
const topics = [{ id: "t", questions: [{ text: "a" }, { text: "b" }] }];

describe("gramer tekrarı", () => {
  it("doğru cevap yeni kart açmaz", () => {
    expect(answerGrammar(EMPTY_STATE, "t", "a", true, now)).toBe(EMPTY_STATE);
  });
  it("yanlış cevap soruyu tekrar listesine alır, doğru bilinince ileri atar", () => {
    const wrong = answerGrammar(EMPTY_STATE, "t", "a", false, now);
    expect(dueGrammar(wrong, topics, later).map((d) => d.question.text)).toEqual(["a"]);
    const right = answerGrammar(wrong, "t", "a", true, later);
    expect(dueGrammar(right, topics, later)).toEqual([]);
  });
});

describe("gramer verisi", () => {
  it("her konuda 10 farklı soru, her soruda 4 farklı şık var", () => {
    expect(new Set(data.topics.map((t) => t.id)).size).toBe(data.topics.length);
    for (const t of data.topics) {
      expect(t.questions.length, t.id).toBe(10);
      expect(new Set(t.questions.map((q) => q.text)).size, t.id).toBe(10);
      for (const q of t.questions) expect(new Set(q.options).size, `${t.id}: ${q.text}`).toBe(4);
      for (const row of t.table) expect(row.length, t.id).toBe(t.table[0].length);
    }
  });
});

describe("önerilen konu", () => {
  const sub = (...types: string[]) => ({ result: { errors: types.map((type) => ({ type })) } });
  it("en sık hatanın konusunu verir, 3'ten azsa önermez", () => {
    expect(suggestTopic([sub("hal_eki", "yazım"), sub("hal_eki")])).toBeNull();
    const s = suggestTopic([sub("hal_eki", "hal_eki"), sub("hal_eki", "artikel")])!;
    expect(s).toMatchObject({ topicId: "dativ", count: 3 });
    expect(data.topics.some((t) => t.id === s.topicId)).toBe(true);
  });
});
