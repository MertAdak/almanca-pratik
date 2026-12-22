// Yazılı konuşma pratiği: senaryolar, Claude'a gönderilen metin ve seans özeti.
import { z } from "zod/v4";
import { askClaude, ERROR_TYPES, SentenceCheck } from "./claude";
import { askClaudeCode } from "./claudeCode";
import { displayLemma, WORDS_BY_ID, type Word } from "../data/vocab";
import type { SrsState } from "./srs";
import type { Settings } from "./storage";

export interface Scenario {
  id: string;
  title: string;
  /** Claude'un üstlendiği rol. */
  role: string;
  opening: string;
  /** Claude yokken sırayla sorulan sorular. */
  questions: string[];
}

export const SCENARIOS: Scenario[] = [
  { id: "free", title: "Serbest sohbet", role: "Samimi bir Alman arkadaş; gündelik konularda sohbet et.",
    opening: "Hallo! Schön, dich zu sehen. Wie war deine Woche?",
    questions: ["Was hast du am Wochenende gemacht?", "Was machst du gern in deiner Freizeit?", "Welches Land möchtest du besuchen? Warum?", "Was hast du heute gegessen?", "Was sind deine Pläne für nächstes Jahr?"] },
  { id: "arzt", title: "Doktorda", role: "Aile hekimi; öğrenci hasta.",
    opening: "Guten Tag! Was führt Sie zu mir?",
    questions: ["Seit wann haben Sie diese Beschwerden?", "Wo genau tut es weh?", "Nehmen Sie regelmäßig Medikamente?", "Haben Sie Allergien?", "Brauchen Sie eine Krankschreibung?"] },
  { id: "amt", title: "Bürgeramt", role: "Bürgeramt memuru; öğrenci adres kaydı için gelmiş.",
    opening: "Guten Morgen. Haben Sie einen Termin? Was kann ich für Sie tun?",
    questions: ["Wie ist Ihre neue Adresse?", "Seit wann wohnen Sie dort?", "Haben Sie die Wohnungsgeberbestätigung dabei?", "Wohnen Sie allein in der Wohnung?", "Brauchen Sie sonst noch etwas?"] },
  { id: "cafe", title: "Kafede", role: "Kafede garson.",
    opening: "Hallo! Was darf es sein?",
    questions: ["Möchten Sie den Kaffee mit Milch?", "Darf es noch etwas zu essen sein?", "Zum Mitnehmen oder zum Hiertrinken?", "Hat es Ihnen geschmeckt?", "Zahlen Sie bar oder mit Karte?"] },
  { id: "miete", title: "Ev sahibiyle", role: "Ev sahibi; öğrenci daireye bakıyor ya da bir sorun bildiriyor.",
    opening: "Guten Tag, Sie interessieren sich für die Wohnung? Erzählen Sie mal etwas über sich.",
    questions: ["Was machen Sie beruflich?", "Wann möchten Sie einziehen?", "Haben Sie Haustiere?", "Wie lange möchten Sie bleiben?", "Haben Sie noch Fragen zur Wohnung?"] },
  { id: "job", title: "İş: proje anlatımı", role: "Yazılım şirketinde meslektaş; öğrenci data engineer ve projesini anlatıyor. Teknik sorular sor.",
    opening: "Hallo! Du arbeitest doch an der neuen Datenpipeline, oder? Erzähl mal, worum geht es?",
    questions: ["Welche Daten verarbeitet die Pipeline?", "Welche Technologien benutzt ihr?", "Was war das größte Problem?", "Wie testet ihr die Datenqualität?", "Was sind die nächsten Schritte?"] },
  { id: "sprechen", title: "Sınav provası (Sprechen)", role: "Goethe/TELC Sprechen sınav eşi: bir konu üzerine görüş iste, karşı görüş sun, birlikte plan yaptır.",
    opening: "Unser Thema heute: Homeoffice. Was ist Ihre Meinung dazu?",
    questions: ["Welche Vorteile sehen Sie?", "Und welche Nachteile gibt es?", "Wie ist die Situation in Ihrem Heimatland?", "Jemand sagt: Im Büro arbeitet man besser. Was antworten Sie?", "Können Sie Ihre Meinung kurz zusammenfassen?"] },
];

/** Son 7 günde çalışılan kelimelerden en fazla `max` tanesi, en yenisi önce. */
export function weekWords(srs: SrsState, now: Date = new Date(), max = 8): Word[] {
  const from = now.getTime() - 7 * 864e5;
  return Object.entries(srs.cards)
    .filter(([k, c]) => k.endsWith("|de-tr") && (c.last_review ?? 0) >= from)
    .sort((a, b) => b[1].last_review! - a[1].last_review!)
    .flatMap(([k]) => WORDS_BY_ID.get(k.split("|")[0]) ?? [])
    .slice(0, max);
}

export function weekScenario(words: Word[]): Scenario {
  const list = words.map(displayLemma).join(", ");
  return {
    id: "week",
    title: "Haftanın kelimeleri",
    role: `Samimi bir sohbet arkadaşı. Öğrenciyi şu kelimeleri cümlede kullanmaya yönlendiren sorular sor: ${list}`,
    opening: `Lass uns reden! Versuch, diese Wörter zu benutzen: ${list}.`,
    questions: words.map((w) => `Bilde einen Satz mit „${displayLemma(w)}“.`),
  };
}

export const ChatTurn = z.object({
  check: z.object({
    correct: z.boolean().describe("Öğrencinin son mesajı dilbilgisi açısından doğru mu"),
    corrected: z.string().describe("Düzeltilmiş mesaj; hata yoksa aynısı"),
    errors: z.array(z.object({
      type: z.enum(ERROR_TYPES),
      wrong: z.string(),
      fix: z.string(),
      explanation_tr: z.string().describe("Türkçe, en fazla 1-2 kısa cümle"),
    })),
  }),
  natural_alternative: z.string().describe("Mesajın daha doğal hali; gerek yoksa boş"),
  reply: z.string().describe("Rolünde Almanca cevap, 1-3 cümle, sohbeti sürdüren bir soruyla biter"),
  reply_tr: z.string().describe("Cevabın Türkçe çevirisi"),
});
export type ChatTurn = z.infer<typeof ChatTurn>;

export const CHAT_SYSTEM = `Türk bir öğrenciyle Almanca konuşma pratiği yapıyorsun.
Sana senaryo, seviye, konuşma geçmişi ve öğrencinin son mesajı verilir.
- Verilen rolde kal, öğrencinin seviyesine uygun Almanca ile kısa cevap ver.
- Yalnızca öğrencinin SON mesajını kontrol et. Gerçek hataları işaretle; üslup tercihini hata sayma.
- Açıklamalar Türkçe, kısa ve somut.`;

export interface Message { from: "claude" | "me"; text: string }

/** Son mesajlarla istek metni; uzun sohbette maliyet büyümesin diye geçmiş kısaltılır. */
export function buildChatMessage(scenario: Scenario, level: string, history: Message[], message: string): string {
  return [
    `Senaryo: ${scenario.role}`,
    `Öğrenci seviyesi: ${level}`,
    "Geçmiş:",
    ...history.slice(-10).map((m) => `${m.from === "me" ? "Öğrenci" : "Sen"}: ${m.text}`),
    `Öğrencinin son mesajı: ${message.trim()}`,
  ].join("\n");
}

export function askChat(settings: Settings, apiKey: string, user: string): Promise<ChatTurn> {
  return settings.checker === "claude-code"
    ? askClaudeCode(settings.model, CHAT_SYSTEM, user, ChatTurn)
    : askClaude({ apiKey, model: settings.model, system: CHAT_SYSTEM, user, schema: ChatTurn });
}

/** Sohbet düzeltmesi, ilerleme ve "son düzeltme" listelerinin kullandığı biçime çevrilir. */
export function toSentenceCheck(t: ChatTurn): SentenceCheck {
  return { ...t.check, used_target_word: true, natural_alternative: t.natural_alternative, tip_tr: "" };
}

/** Seanstaki hata türleri, en sık olan önce. */
export function summarize(turns: ChatTurn[]): [string, number][] {
  const n = new Map<string, number>();
  for (const t of turns) for (const e of t.check.errors) n.set(e.type, (n.get(e.type) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]);
}
