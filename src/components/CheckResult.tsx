import type { SentenceCheck } from "../lib/claude";
import { PenLine } from "./Pen";

/** Claude'un cümle kontrolü sonucu: kırmızı kalem, hata türleri, daha doğal alternatif, ipucu. */
export function CheckResult({ result, sentence, missingLabel = "Hedef kelimeyi kullanmadın" }: {
  result: SentenceCheck;
  sentence: string;
  missingLabel?: string;
}) {
  const ok = result.correct && result.errors.length === 0;
  return (
    <div className={`result ${ok ? "ok-box" : "bad-box"}`}>
      <div className="headline">{ok ? "Doğru!" : result.used_target_word ? "Öğretmenin düzeltmeleri" : missingLabel}</div>
      {!ok ? <PenLine sentence={sentence} fixes={result.errors} corrected={result.corrected} write /> : null}
      {!ok && result.errors.length === 0 ? <p className="pen-line" lang="de">{result.corrected}</p> : null}
      <div className="err-list write-note">
        {result.errors.map((e, i) => (
          <div key={i} className="err small">
            <span className="tag">{e.type.replace(/_/g, " ")}</span>{e.explanation_tr}
          </div>
        ))}
      </div>
      {result.natural_alternative && result.natural_alternative !== result.corrected ? (
        <div className="small">Daha doğal: <i>{result.natural_alternative}</i></div>
      ) : null}
      {result.tip_tr ? <div className="small muted">İpucu: {result.tip_tr}</div> : null}
    </div>
  );
}
