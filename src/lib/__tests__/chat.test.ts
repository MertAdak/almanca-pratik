import { describe, expect, it } from "vitest";
import { buildChatMessage, ChatTurn, SCENARIOS, summarize, toSentenceCheck, weekScenario, weekWords } from "../chat";
import { parseClaudeCodeOutput } from "../claudeCode";
import { WORDS } from "../../data/vocab";
import { EMPTY_STATE } from "../srs";

const turn: ChatTurn = {
  check: { correct: false, corrected: "Ich habe gegessen.", errors: [{ type: "fiil_çekimi", wrong: "gegesst", fix: "gegessen", explanation_tr: "essen düzensiz." }] },
  natural_alternative: "", reply: "Was denn?", reply_tr: "Ne yedin?",
};

describe("konuşma pratiği", () => {
  it("geçmişi kısaltır, son mesajı ekler", () => {
    const history = Array.from({ length: 30 }, (_, i) => ({ from: "me" as const, text: `m${i}` }));
    const msg = buildChatMessage(SCENARIOS[0], "B2", history, " Hallo ");
    expect(msg).not.toContain("m19");
    expect(msg).toContain("m20");
    expect(msg.endsWith("Öğrencinin son mesajı: Hallo")).toBe(true);
  });
  it("Claude Code cevabını okur, özetler ve gönderime çevirir", () => {
    const parsed = parseClaudeCodeOutput(JSON.stringify({ is_error: false, structured_output: turn }), ChatTurn);
    expect(summarize([parsed, parsed])).toEqual([["fiil_çekimi", 2]]);
    expect(toSentenceCheck(parsed).errors).toHaveLength(1);
  });
  it("haftanın kelimeleri yalnızca son 7 günden gelir", () => {
    const now = new Date("2026-12-22T10:00:00");
    const card = (days: number) => ({ last_review: now.getTime() - days * 864e5 });
    const srs = { ...EMPTY_STATE, cards: { [`${WORDS[0].id}|de-tr`]: card(1), [`${WORDS[1].id}|de-tr`]: card(9) } } as never;
    const words = weekWords(srs, now);
    expect(words.map((w) => w.id)).toEqual([WORDS[0].id]);
    expect(weekScenario(words).questions).toHaveLength(1);
  });
  it("her senaryonun anahtarsız mod için soruları var", () => {
    for (const s of SCENARIOS) expect(s.questions.length).toBeGreaterThanOrEqual(5);
  });
});
