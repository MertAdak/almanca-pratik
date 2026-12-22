// Gramer sorularının tekrar kartları: yanlış yapılan soru FSRS'e girer, doğru bilindikçe seyrelir.
import { cardKey, grade, Rating, type SrsState } from "./srs";

export const grammarId = (topicId: string, text: string) => `g:${topicId}:${text}`;

/** Bir cevabı işler. Yanlışsa kart açılır/geriler; doğruysa yalnızca vadesi gelmiş kart ilerler. */
export function answerGrammar(state: SrsState, topicId: string, text: string, correct: boolean, now: Date = new Date()): SrsState {
  const id = grammarId(topicId, text);
  if (!correct) return grade(state, id, "grammar", Rating.Again, now);
  const c = state.cards[cardKey(id, "grammar")];
  if (!c || c.due > now.getTime()) return state;
  return grade(state, id, "grammar", Rating.Good, now);
}

/** Vadesi gelmiş sorular, en eskisi önce. Veriden silinmiş soruların kartları atlanır. */
export function dueGrammar<Q extends { text: string }>(
  state: SrsState,
  topics: { id: string; questions: Q[] }[],
  now: Date = new Date(),
): { topicId: string; question: Q }[] {
  return topics
    .flatMap((t) => t.questions.map((q) => ({ topicId: t.id, question: q, card: state.cards[cardKey(grammarId(t.id, q.text), "grammar")] })))
    .filter((x) => x.card && x.card.due <= now.getTime())
    .sort((a, b) => a.card.due - b.card.due)
    .map(({ topicId, question }) => ({ topicId, question }));
}

/** Cümle hata türü -> onu çalıştıran gramer konusu. */
const TOPIC_FOR: Record<string, string> = {
  artikel: "akkusativ",
  hal_eki: "dativ",
  kelime_sırası: "nebensatz",
  edat: "wechsel",
};

/** Son 30 gönderimde en az 3 kez yapılan, konusu olan en sık hata; yoksa null. */
export function suggestTopic(subs: { result?: { errors: { type: string }[] } }[]): { topicId: string; type: string; count: number } | null {
  const n = new Map<string, number>();
  for (const s of subs.slice(-30)) for (const e of s.result?.errors ?? []) if (TOPIC_FOR[e.type]) n.set(e.type, (n.get(e.type) ?? 0) + 1);
  const top = [...n].sort((a, b) => b[1] - a[1])[0];
  return top && top[1] >= 3 ? { topicId: TOPIC_FOR[top[0]], type: top[0], count: top[1] } : null;
}
