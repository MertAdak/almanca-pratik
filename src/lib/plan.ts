import { dayKey, type QueueItem } from "./srs";

/** Günlük cümle hedefi (şimdilik sabit). */
export const SENTENCE_GOAL = 5;

// Kaba süre tahminleri (dakika): bir tekrar kartı, bir yeni kelime, bir cümle.
const MIN_PER = { due: 0.4, new: 0.8, write: 2.5 };
const GAME_MIN = 5;
/** Test adımı bu kadar çalışılmış kelimeden sonra plana girer. */
const QUIZ_MIN = 5;

export type StepId = "due" | "new" | "verbs" | "quiz" | "grammar" | "write" | "game";
export interface PlanStep {
  id: StepId;
  title: string;
  detail: string;
  remaining: number;
  done: boolean;
  /** Bugün bu adımda yapılacak bir şey yoktu (yeni başlayan, vadesi gelen kart yok). */
  skipped?: boolean;
  /** Kalan işin tahmini süresi. */
  minutes: number;
}

export const isNewWord = (q: QueueItem) => q.isNew && q.dir === "de-tr";

/** Bugünün ödev listesi: tekrar kartları, yeni kelimeler, cümle yazma. */
export function dayPlan(
  queue: QueueItem[],
  submissionTimes: number[],
  newPerDay: number,
  now: Date = new Date(),
  reviewedToday = 0,
  gamesToday = 0,
  /** Bugün kalan fiil formu kartı; null: adım gösterilmez. */
  verbsLeft: number | null = null,
  verbsToday = 0,
  /** Test ve gramer tekrarı; çalışılmış kelime ya da vadesi gelen soru yoksa adım gösterilmez. */
  extra: { studied?: number; quizToday?: number; grammarDue?: number } = {},
): PlanStep[] {
  const due = queue.filter((q) => !isNewWord(q));
  const reverse = due.filter((q) => q.isNew).length;
  const fresh = queue.filter(isNewWord).length;
  const today = dayKey(now);
  const written = submissionTimes.filter((t) => dayKey(new Date(t)) === today).length;
  const toWrite = Math.max(0, SENTENCE_GOAL - written);

  const steps: PlanStep[] = [
    {
      id: "due",
      title: "Tekrar kartları",
      detail: due.length
        ? [due.length - reverse ? `${due.length - reverse} tekrar` : "", reverse ? `${reverse} ters kart (yazarak)` : ""]
            .filter(Boolean).join(" · ")
        : reviewedToday ? "Bugünlük tekrar bitti" : "Bugün vadesi gelen kart yok",
      remaining: due.length,
      done: due.length === 0,
      skipped: due.length === 0 && reviewedToday === 0,
      minutes: Math.ceil(due.length * MIN_PER.due),
    },
  ];
  if (newPerDay > 0) {
    steps.push({
      id: "new",
      title: "Yeni kelimeler",
      detail: fresh ? `${fresh} yeni kelime` : "Bugünkü yeni kelimeler bitti",
      remaining: fresh,
      done: fresh === 0,
      minutes: Math.ceil(fresh * MIN_PER.new),
    });
  }
  if (verbsLeft !== null) {
    steps.push({
      id: "verbs",
      title: "Fiil formları",
      detail: verbsLeft ? `${verbsLeft} fiil · Präteritum ve Perfekt` : verbsToday ? "Bugünkü fiiller bitti" : "Bugün fiil kartı yok",
      remaining: verbsLeft,
      done: verbsLeft === 0,
      skipped: verbsLeft === 0 && verbsToday === 0,
      minutes: Math.ceil(verbsLeft * 0.7),
    });
  }
  if ((extra.studied ?? 0) >= QUIZ_MIN) {
    const n = Math.min(extra.studied!, 10);
    steps.push({
      id: "quiz",
      title: "Kendini test et",
      detail: extra.quizToday ? `${extra.quizToday} test çözüldü` : `En zorlandığın ${n} kelime`,
      remaining: extra.quizToday ? 0 : 1,
      done: !!extra.quizToday,
      minutes: extra.quizToday ? 0 : Math.ceil(n * 0.5),
    });
  }
  if (extra.grammarDue) {
    steps.push({
      id: "grammar",
      title: "Gramer tekrarı",
      detail: `Yanlış yaptığın ${extra.grammarDue} soru`,
      remaining: extra.grammarDue,
      done: false,
      minutes: Math.ceil(extra.grammarDue * 0.4),
    });
  }
  steps.push({
    id: "write",
    title: "Cümle yaz",
    detail: `${Math.min(written, SENTENCE_GOAL)}/${SENTENCE_GOAL} cümle`,
    remaining: toWrite,
    done: toWrite === 0,
    minutes: Math.ceil(toWrite * MIN_PER.write),
  });
  steps.push({
    id: "game",
    title: "Bir oyun turu",
    detail: gamesToday ? `${gamesToday} tur oynandı` : "Eşleştirme ya da artikel yağmuru",
    remaining: gamesToday ? 0 : 1,
    done: gamesToday > 0,
    minutes: gamesToday ? 0 : GAME_MIN,
  });
  return steps;
}
