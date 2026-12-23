import { dayLabel, FIX_DAYS, recentFixes } from "../lib/history";
import { topErrors, type Submission } from "../lib/store";
import { PenLine } from "./Pen";

/** Son düzeltmeler: en yenisi açık, eskileri katlı; kırmızı kalem ve el yazısı notla. */
export function Fixes({ subs }: { subs: Submission[] }) {
  const [last, ...older] = recentFixes(subs);
  const errs = topErrors(subs);
  return (
    <section aria-labelledby="fix-h">
      <h3 id="fix-h">Son düzeltme</h3>
      {last?.result ? (
        <>
          <PenLine sentence={last.sentence} fixes={last.result.errors} corrected={last.result.corrected} />
          <p className="pen-note">{last.result.errors[0].explanation_tr}</p>
        </>
      ) : (
        <p className="muted">Son {FIX_DAYS} günde Claude'un düzelttiği cümleler burada, kırmızı kalemle görünür.</p>
      )}
      {older.length ? (
        <details className="fix-history">
          <summary>Son {FIX_DAYS} günün diğer düzeltmeleri ({older.length})</summary>
          {older.map((f, i) => {
            const day = dayLabel(f.at);
            return (
              <div key={f.at}>
                {i === 0 || dayLabel(older[i - 1].at) !== day ? <div className="fix-day">{day}</div> : null}
                <PenLine sentence={f.sentence} fixes={f.result!.errors} corrected={f.result!.corrected} />
                {f.result!.errors.map((e, j) => <p key={j} className="small muted" style={{ margin: 0 }}>{e.explanation_tr}</p>)}
              </div>
            );
          })}
        </details>
      ) : null}
      {errs.length ? (
        <p className="small muted">En sık: {errs.slice(0, 3).map(([t, n]) => `${t.replace(/_/g, " ")} (${n})`).join(", ")}</p>
      ) : null}
    </section>
  );
}
