import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod/v4";
import { displayLemma, type Word } from "../data/vocab";
import type { ClaudeModel } from "./storage";

export const ERROR_TYPES = [
  "artikel",
  "hal_eki",
  "fiil_çekimi",
  "kelime_sırası",
  "kelime_seçimi",
  "yazım",
  "zaman",
  "edat",
  "diğer",
] as const;

export const SentenceCheck = z.object({
  correct: z.boolean().describe("Cümle dilbilgisi açısından doğru ve hedef kelime doğru anlamda kullanılmış mı"),
  used_target_word: z.boolean().describe("Hedef kelime (herhangi bir çekimli haliyle) cümlede kullanılmış mı"),
  corrected: z.string().describe("Düzeltilmiş cümle. Hata yoksa öğrencinin cümlesinin aynısı."),
  errors: z
    .array(
      z.object({
        type: z.enum(ERROR_TYPES),
        wrong: z.string().describe("Hatalı kısım, öğrencinin cümlesinden aynen"),
        fix: z.string().describe("Doğru hali"),
        explanation_tr: z.string().describe("Türkçe, en fazla 1-2 kısa cümle"),
      }),
    )
    .describe("Hata yoksa boş liste"),
  natural_alternative: z.string().describe("Aynı anlamı veren, anadili Almanca biri için daha doğal bir cümle"),
  tip_tr: z.string().describe("Bu kelimeyle ilgili kısa bir Türkçe ipucu (kalıp, edat, sık kullanım). Tek cümle."),
});
export type SentenceCheck = z.infer<typeof SentenceCheck>;

export const SYSTEM_PROMPT = `Sen Türk bir öğrenciye Almanca öğreten deneyimli bir öğretmensin.
Öğrenci verilen hedef kelimeyle kendi yazdığı bir Almanca cümleyi gönderir. Görevin cümleyi kontrol etmek.

Kurallar:
- Yalnızca gerçek hataları işaretle: artikel, hal ekleri (Nominativ/Akkusativ/Dativ/Genitiv), fiil çekimi, kelime sırası (V2, yan cümlede fiil sonda), edat, zaman, yazım (büyük harf dahil), yanlış kelime seçimi.
- Üslup tercihlerini hata sayma; onları "natural_alternative" alanında göster.
- Açıklamalar Türkçe, kısa ve somut olsun. Gerekirse Türkçeyle kıyasla (ör. "Akkusativ, Türkçedeki -i hali gibi").
- Düzeltilmiş cümlede öğrencinin anlatmak istediği anlamı koru, cümleyi baştan yazma.
- Hedef kelime cümlede yoksa used_target_word=false yap ve correct=false olsun.
- Öğrencinin seviyesine uygun bir dil kullan.`;

export function buildUserMessage(word: Word, sentence: string, level: string, context?: string): string {
  const meaning = word.tr.slice(0, 3).join(", ");
  return [
    `Öğrenci seviyesi: ${level}`,
    `Hedef kelime: ${displayLemma(word)} (${meaning})`,
    context ? `Görev: ${context}` : null,
    `Öğrencinin cümlesi: ${sentence.trim()}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export class ClaudeError extends Error {}

/** API'den şemaya uyan cevap ister; hataları Türkçe ClaudeError'a çevirir. */
export async function askClaude<T extends z.ZodType>(opts: {
  apiKey: string;
  model: ClaudeModel;
  system: string;
  user: string;
  schema: T;
}): Promise<z.infer<T>> {
  const client = new Anthropic({ apiKey: opts.apiKey, dangerouslyAllowBrowser: true });
  try {
    const response = await client.messages.parse({
      model: opts.model,
      max_tokens: 8000,
      output_config: { effort: "low", format: zodOutputFormat(opts.schema) },
      system: [{ type: "text", text: opts.system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: opts.user }],
    });
    if (response.stop_reason === "refusal") {
      throw new ClaudeError("Claude bu metni değerlendirmedi. Değiştirip tekrar dene.");
    }
    if (!response.parsed_output) {
      throw new ClaudeError("Cevap okunamadı, tekrar dene.");
    }
    return response.parsed_output as z.infer<T>;
  } catch (e) {
    if (e instanceof ClaudeError) throw e;
    if (e instanceof Anthropic.AuthenticationError) throw new ClaudeError("API anahtarı geçersiz. Ayarlardan kontrol et.");
    if (e instanceof Anthropic.PermissionDeniedError) throw new ClaudeError("Bu anahtarın bu modele erişimi yok.");
    if (e instanceof Anthropic.RateLimitError) throw new ClaudeError("Çok fazla istek. Biraz bekleyip tekrar dene.");
    if (e instanceof Anthropic.BadRequestError) throw new ClaudeError(`İstek reddedildi: ${e.message}`);
    if (e instanceof Anthropic.APIConnectionError) throw new ClaudeError("Bağlantı kurulamadı. İnternetini kontrol et.");
    if (e instanceof Anthropic.APIError) throw new ClaudeError(`API hatası (${e.status}): ${e.message}`);
    throw e;
  }
}

export function checkSentence(opts: {
  apiKey: string;
  model: ClaudeModel;
  word: Word;
  sentence: string;
  level: string;
  context?: string;
}): Promise<SentenceCheck> {
  return askClaude({
    apiKey: opts.apiKey,
    model: opts.model,
    system: SYSTEM_PROMPT,
    user: buildUserMessage(opts.word, opts.sentence, opts.level, opts.context),
    schema: SentenceCheck,
  });
}

/** Claude Pro (Claude Code) yolunda ücret yok; modeller Pro kullanım sınırından farklı hızda yer. */
export const MODEL_LABELS_PRO: Record<ClaudeModel, string> = {
  "claude-opus-5-5": "Claude Opus 5.5 (en iyi kalite, Pro sınırını daha hızlı doldurur)",
  "claude-haiku-5-5": "Claude Haiku 5.5 (hızlı, Pro sınırını az kullanır)",
};

export const MODEL_LABELS: Record<ClaudeModel, string> = {
  "claude-opus-5-5": "Claude Opus 5.5 (en iyi kalite, ~1 sent/cümle)",
  "claude-haiku-5-5": "Claude Haiku 5.5 (çok ucuz, ~0,03 sent/cümle)",
};
