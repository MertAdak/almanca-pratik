import { describe, expect, it } from "vitest";
import { parseClaudeCodeOutput, SENTENCE_SCHEMA } from "../claudeCode";

const ok = {
  correct: false, used_target_word: true, corrected: "Ich habe den Antrag abgegeben.",
  errors: [{ type: "hal_eki", wrong: "der", fix: "den", explanation_tr: "Akkusativ." }],
  natural_alternative: "Ich habe den Antrag eingereicht.", tip_tr: "einen Antrag stellen.",
};

describe("Claude Code çıktısı", () => {
  it("şema geçerli bir JSON Schema nesnesi", () => {
    const s = JSON.parse(SENTENCE_SCHEMA);
    expect(s.type).toBe("object");
    expect(s.properties.errors.type).toBe("array");
  });
  it("structured_output'u okur", () => {
    const r = parseClaudeCodeOutput(JSON.stringify({ result: "", structured_output: ok, is_error: false }));
    expect(r.errors[0].fix).toBe("den");
  });
  it("yapılandırılmış alan yoksa metindeki JSON'u kullanır", () => {
    const r = parseClaudeCodeOutput(JSON.stringify({ result: "```json\n" + JSON.stringify(ok) + "\n```" }));
    expect(r.corrected).toBe(ok.corrected);
  });
  it("giriş yapılmamışsa anlaşılır hata verir", () => {
    expect(() => parseClaudeCodeOutput(JSON.stringify({ is_error: true, result: "Not logged in · Please run /login" })))
      .toThrow(/giriş yapılmamış/);
  });
  it("JSON olmayan çıktıda hata verir", () => {
    expect(() => parseClaudeCodeOutput("Error: boom")).toThrow(/beklenmeyen/);
  });
  it("biçim tutmazsa hata verir", () => {
    expect(() => parseClaudeCodeOutput(JSON.stringify({ structured_output: { correct: true } }))).toThrow(/biçimde/);
  });
});
