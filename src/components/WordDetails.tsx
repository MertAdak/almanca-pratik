import { displayLemma, type Word } from "../data/vocab";
import { articlesOf } from "../lib/answer";

/** Tek artikelli isimlere renk verir; "der/das" gibi çiftler renksiz kalır. */
export function articleClass(w: Word): string {
  const arts = articlesOf(w);
  return arts.length === 1 ? `art-${arts[0]}` : "";
}

export function Lemma({ word }: { word: Word }) {
  return <span className={`lemma ${articleClass(word)}`}>{displayLemma(word)}</span>;
}

/** `showMeaning` false: anlam zaten soru olarak gösterildiyse tekrar yazılmaz. */
export function WordDetails({ word, showMeaning = true }: { word: Word; showMeaning?: boolean }) {
  return (
    <div className="details">
      {showMeaning ? (
        <div className="meaning">
          {word.tr.join(", ")}
          {word.u ? <span className="badge">doğrulanmadı</span> : null}
        </div>
      ) : null}
      {word.pl ? <div className="muted">Çoğul: die {word.pl}</div> : null}
      {word.v ? (
        <div className="verb">
          <span>{word.v.pr}</span> · <span>{word.v.pt}</span> · <span>{word.v.pf}</span>
          {word.v.g ? <span className="badge">haben/sein tahmini</span> : null}
        </div>
      ) : null}
      {word.ex?.length ? (
        <ul className="examples">
          {word.ex.map((e) => (
            <li key={e.de}>
              <div lang="de">{e.de}</div>
              {e.tr ? <div className="muted small">{e.tr}</div> : e.en ? <div className="muted small" lang="en">EN: {e.en}</div> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {word.ex?.length && word.exGen ? <div className="muted small">Örnek cümleler Claude ile üretildi.</div> : null}
      {word.ex?.length && word.exTr ? <div className="muted small">Türkçe çeviriler Claude ile yapıldı.</div> : null}
    </div>
  );
}
