import type { Word } from "../data/vocab";
import { buildUserMessage, checkSentence, type SentenceCheck } from "./claude";
import { checkWithClaudeCode } from "./claudeCode";
import type { Settings } from "./storage";

/** Claude kontrolü kullanılabilir mi: Pro (Claude Code) yolunda her zaman, API yolunda anahtar varsa. */
export function canCheck(settings: Settings, apiKey: string): boolean {
  return settings.checker === "claude-code" || apiKey.trim().length > 0;
}

/** Seçili yoldan (Claude Pro ya da API) bir cümleyi kontrol ettirir. context: göreve özel talimat. */
export function checkWith(settings: Settings, apiKey: string, word: Word, sentence: string, context?: string): Promise<SentenceCheck> {
  return settings.checker === "claude-code"
    ? checkWithClaudeCode(settings.model, buildUserMessage(word, sentence, word.lv, context))
    : checkSentence({ apiKey, model: settings.model, word, sentence, level: word.lv, context });
}
