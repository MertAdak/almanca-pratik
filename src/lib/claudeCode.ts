import { invoke, isTauri } from "@tauri-apps/api/core";
import { z } from "zod/v4";
import { ClaudeError, SentenceCheck, SYSTEM_PROMPT } from "./claude";
import { isWindows, TERMINAL } from "./platform";
import type { ClaudeModel } from "./storage";

/** Claude Code kurulum komutu (resmi yerel yükleyici). */
export const INSTALL_COMMAND = isWindows
  ? "irm https://claude.ai/install.ps1 | iex"
  : "curl -fsSL https://claude.ai/install.sh | bash";

export const SENTENCE_SCHEMA = JSON.stringify(z.toJSONSchema(SentenceCheck, { target: "draft-7" }));

const NOT_FOUND = `Claude Code bulunamadı. ${TERMINAL}'de kur: ${INSTALL_COMMAND} — sonra bir kez "claude" yazıp Pro hesabınla giriş yap.`;

function errorText(raw: unknown): string {
  return typeof raw === "string" ? raw : raw instanceof Error ? raw.message : String(raw);
}

/** `claude -p --output-format json` çıktısını SentenceCheck'e çevirir; olmazsa anlaşılır bir hata fırlatır. */
export function parseClaudeCodeOutput(stdout: string): SentenceCheck {
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(stdout);
  } catch {
    throw new ClaudeError(`Claude Code beklenmeyen bir cevap verdi: ${stdout.slice(0, 160)}`);
  }
  const result = typeof data.result === "string" ? data.result : "";
  // Yedek: yapılandırılmış alan yoksa ama metin cevap şemaya uyan bir JSON ise onu kullan.
  if (!data.is_error && !data.structured_output && result) {
    const m = result.match(/\{[\s\S]*\}/);
    if (m) {
      try {
        const fromText = SentenceCheck.safeParse(JSON.parse(m[0]));
        if (fromText.success) return fromText.data;
      } catch { /* aşağıdaki hata yoluna düş */ }
    }
  }
  if (data.is_error || !data.structured_output) {
    if (/log ?in|logged|auth|credential|api key/i.test(result)) {
      throw new ClaudeError(`Claude Code'a giriş yapılmamış. ${TERMINAL}'de "claude" yazıp Pro hesabınla giriş yap, sonra tekrar dene.`);
    }
    if (/limit|usage|rate/i.test(result)) {
      throw new ClaudeError(`Claude Pro kullanım sınırına ulaşıldı: ${result.slice(0, 200)}`);
    }
    throw new ClaudeError(result ? `Claude Code: ${result.slice(0, 240)}` : "Claude Code cevap üretemedi, tekrar dene.");
  }
  const parsed = SentenceCheck.safeParse(data.structured_output);
  if (!parsed.success) throw new ClaudeError("Claude Code'un cevabı beklenen biçimde değil, tekrar dene.");
  return parsed.data;
}

export async function checkWithClaudeCode(model: ClaudeModel, userMessage: string): Promise<SentenceCheck> {
  if (!isTauri()) throw new ClaudeError("Claude Pro yolu yalnızca masaüstü uygulamasında çalışır (npm run tauri dev).");
  let stdout: string;
  try {
    stdout = await invoke<string>("claude_code_check", {
      system: SYSTEM_PROMPT,
      prompt: userMessage,
      schema: SENTENCE_SCHEMA,
      model,
    });
  } catch (e) {
    const msg = errorText(e);
    if (msg === "CLAUDE_NOT_FOUND") throw new ClaudeError(NOT_FOUND);
    if (msg === "TIMEOUT") throw new ClaudeError("Claude Code 2 dakikada cevap vermedi. Tekrar dene.");
    throw new ClaudeError(`Claude Code çalıştırılamadı: ${msg}`);
  }
  return parseClaudeCodeOutput(stdout);
}

/** Ayarlar için: kurulu sürüm ya da kurulum talimatı. */
export async function claudeCodeStatus(): Promise<{ ok: boolean; text: string }> {
  if (!isTauri()) return { ok: false, text: "Yalnızca masaüstü uygulamasında kontrol edilebilir." };
  try {
    return { ok: true, text: `Kurulu: ${await invoke<string>("claude_code_version")}` };
  } catch (e) {
    return { ok: false, text: errorText(e) === "CLAUDE_NOT_FOUND" ? NOT_FOUND : `Kontrol edilemedi: ${errorText(e)}` };
  }
}
