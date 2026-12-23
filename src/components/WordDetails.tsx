import { useState } from "react";
import { displayLemma, relationsOf, type Word } from "../data/vocab";
import { setMeaning } from "../lib/meanings";
import { articlesOf } from "../lib/answer";
import { PERSONS, personsOf, presentForms, preteriteFor } from "../lib/verbs";
import { Speak } from "./Speak";

/** Tek artikelli isimlere renk verir; "der/das" gibi çiftler renksiz kalır. */
export function articleClass(w: Word): string {
  const arts = articlesOf(w);
  return arts.length === 1 ? `art-${arts[0]}` : "";
}

export function Lemma({ word }: { word: Word }) {
  const text = displayLemma(word);
  // Uzun kelimeler sayfadan taşmasın diye kademeli küçülür.
  const size = text.length > 22 ? " xlong" : text.length > 14 ? " long" : "";
  return <span className={`lemma${size} ${articleClass(word)}`} lang="de">{text}</span>;
}

/** Türkçe anlam; kullanıcı yanlış bulduğunu düzeltebilir (boş bırakırsa eski anlam döner). */
function Meaning({ word }: { word: Word }) {
  const [draft, setDraft] = useState<string | null>(null);
  if (draft === null) {
    return (
      <div className="meaning">
        {word.tr.join(", ")}
        {word.u ? <span className="badge">doğrulanmadı</span> : null}
        <button type="button" className="link small" style={{ marginLeft: 10 }} onClick={() => setDraft(word.tr.join(", "))}>anlamı düzelt</button>
      </div>
    );
  }
  const commit = () => { setMeaning(word, draft); setDraft(null); };
  return (
    <div className="row start">
      <input
        autoFocus
        aria-label="Türkçe anlam (virgülle ayır)"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          // Kart kısayolları bu kutudaki tuşları görmesin.
          e.stopPropagation();
          if (e.key === "Enter") commit();
          else if (e.key === "Escape") setDraft(null);
        }}
      />
      <button type="button" onClick={commit}>Kaydet</button>
      <button type="button" className="link" onClick={() => setDraft(null)}>Vazgeç</button>
    </div>
  );
}

/** Eş/zıt anlamlılar ve kelime ailesi, Türkçeleriyle. */
function Relations({ word }: { word: Word }) {
  const r = relationsOf(word.id);
  const rows = ([["Eş anlamlı", r.s], ["Zıt anlamlı", r.a], ["Aynı aileden", r.f]] as const).filter(([, ws]) => ws.length);
  if (!rows.length) return null;
  return (
    <dl className="relations small">
      {rows.map(([label, ws]) => (
        <div key={label}>
          <dt className="muted">{label}</dt>
          <dd>{ws.map(({ word: w, tr }) => <span key={w.id}><b lang="de" className={articleClass(w)}>{displayLemma(w)}</b> <span className="muted">{tr}</span></span>)}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Fiil çekimi: Präsens ve Präteritum altı kişide; Perfekt için yardımcı fiil ve Partizip II yeter. */
function Conjugation({ word }: { word: Word }) {
  const v = word.v;
  const present = presentForms(word);
  if (!v?.pt || !present) return null;
  return (
    <section className="conjugation">
      <h3>Çekim</h3>
      <table>
        <thead><tr><td /><th scope="col" lang="de">Präsens</th><th scope="col" lang="de">Präteritum</th></tr></thead>
        <tbody lang="de">
          {personsOf(word).map((p) => (
            <tr key={p}><th scope="row">{PERSONS[p]}</th><td>{present[p]}</td><td>{preteriteFor(word, p)[0]}</td></tr>
          ))}
        </tbody>
      </table>
      {v.p2 ? (
        <p><span className="muted" lang="de">Perfekt</span> <b lang="de">{(v.aux ?? "haben").replace("/", " / ")}</b> + <b lang="de">{v.p2}</b>
          {v.g ? <span className="badge">haben/sein tahmini</span> : null}</p>
      ) : null}
    </section>
  );
}

/** Anlam, çoğul ve fiil biçimleri; `table` ile fiilin tam çekim tablosu. */
export function WordHead({ word, showMeaning = true, table = false }: { word: Word; showMeaning?: boolean; table?: boolean }) {
  // Tablo temel biçimleri zaten içerir; kurulamıyorsa kısa satır kalır.
  const full = table && !!word.v?.pt && !!presentForms(word);
  return (
    <div className="details">
      {showMeaning ? <Meaning key={word.id} word={word} /> : null}
      {word.pl ? <div className="muted">Çoğul: die {word.pl}</div> : null}
      {full ? <Conjugation word={word} /> : word.v ? (
        <div className="verb">
          <span>{word.v.pr}</span> · <span>{word.v.pt}</span> · <span>{word.v.pf}</span>
          {word.v.g ? <span className="badge">haben/sein tahmini</span> : null}
        </div>
      ) : null}
    </div>
  );
}

/** Örnek cümleler ve kelime ailesi. */
export function WordMore({ word }: { word: Word }) {
  return (
    <div className="details">
      {word.ex?.length ? (
        <ul className="examples">
          {word.ex.map((e) => (
            <li key={e.de}>
              <div lang="de">{e.de} <Speak text={e.de} /></div>
              {e.tr ? <div className="muted small">{e.tr}</div> : e.en ? <div className="muted small" lang="en">EN: {e.en}</div> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {word.ex?.length && word.exGen ? <div className="muted small">Örnek cümleler Claude ile üretildi.</div> : null}
      {word.ex?.length && word.exTr ? <div className="muted small">Türkçe çeviriler Claude ile yapıldı.</div> : null}
      <Relations word={word} />
    </div>
  );
}

/** `showMeaning` false: anlam zaten soru olarak gösterildiyse tekrar yazılmaz. */
export function WordDetails({ word, showMeaning = true, table = false }: { word: Word; showMeaning?: boolean; table?: boolean }) {
  return <><WordHead word={word} showMeaning={showMeaning} table={table} /><WordMore word={word} /></>;
}
