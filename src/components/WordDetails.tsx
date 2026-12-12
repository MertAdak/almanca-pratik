import { displayLemma, type Word } from "../data/vocab";

export function articleClass(w: Word): string {
  return w.p === "noun" && w.a ? `art-${w.a}` : "";
}

export function Lemma({ word }: { word: Word }) {
  return <span className={`lemma ${articleClass(word)}`}>{displayLemma(word)}</span>;
}

export function WordDetails({ word }: { word: Word }) {
  return (
    <div className="details">
      <div className="meaning">
        {word.tr.join(", ")}
        {word.u ? <span className="badge" title="Türkçe anlam otomatik üretildi, doğrulanmadı">?</span> : null}
      </div>
      {word.pl ? <div className="muted">Çoğul: die {word.pl}</div> : null}
      {word.v ? (
        <div className="verb">
          <span>{word.v.pr}</span> · <span>{word.v.pt}</span> · <span>{word.v.pf}</span>
          {word.v.g ? <span className="badge" title="haben/sein kuralla tahmin edildi">?</span> : null}
        </div>
      ) : null}
      {word.ex?.length ? (
        <ul className="examples">
          {word.ex.map((e) => (
            <li key={e.de}>
              <div>{e.de}</div>
              {e.en ? <div className="muted small">{e.en}</div> : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className="muted small">Bu kelime için henüz örnek cümle yok.</div>
      )}
    </div>
  );
}
