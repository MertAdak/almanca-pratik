import { useDeferredValue, useMemo, useState } from "react";
import { filterWords, isHard, searchWords, type DictFilter } from "../lib/dict";
import { cardKey, toggleWanted, type SrsState } from "../lib/srs";
import { masteryLabel } from "../lib/mastery";
import { Lemma, WordDetails } from "../components/WordDetails";
import { Side, useWide } from "../components/Side";
import { Speak } from "../components/Speak";
import { displayLemma, WORDS_BY_ID } from "../data/vocab";

const PAGE = 40;
const FILTERS: [DictFilter, string][] = [["all", "Tümü"], ["studied", "Çalıştıklarım"], ["hard", "Zorlandıklarım"], ["wanted", "Eklediklerim"]];

export function Dictionary({ srs, setSrs }: { srs: SrsState; setSrs: (s: SrsState) => void }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<DictFilter>("all");
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const q = useDeferredValue(query);
  const found = useMemo(() => searchWords(q, filterWords(srs, filter)), [q, filter, srs]);
  const idle = filter === "all" && !q.trim();
  const wanted = new Set(srs.wanted);
  // İki sayfa yan yanayken ayrıntı sağda, dar pencerede kelimenin altında açılır.
  const wide = useWide();
  const shown = open ? WORDS_BY_ID.get(open) : undefined;
  return (
    <>
      <header className="page-head"><h2>Sözlük</h2></header>
      <p className="meta">Almanca ya da Türkçe ara. Eklediğin kelime, seviyesi seçili olmasa da sıradaki yeni kelimelerin başında gelir.</p>
      <input className="dict-search" type="search" autoFocus aria-label="Kelime ara" placeholder="ör. Entscheidung, karar, ging" value={query}
        onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); setOpen(null); }} />
      <div className="row start dict-filters">
        {FILTERS.map(([id, label]) => (
          <button key={id} aria-pressed={filter === id} onClick={() => { setFilter(id); setLimit(PAGE); setOpen(null); }}>{label}</button>
        ))}
      </div>
      {idle ? null : <p className="small muted" role="status">{found.length ? `${found.length} kelime` : "Kelime bulunamadı."}</p>}
      {idle ? null : (
        <ul className="dict">
          {found.slice(0, limit).map((w) => {
            const started = !!srs.cards[cardKey(w.id, "de-tr")];
            return (
              <li key={w.id} className={open === w.id ? "open" : undefined}>
                <div className="dict-row">
                  <button className="dict-word" aria-expanded={open === w.id} onClick={() => setOpen(open === w.id ? null : w.id)}>
                    <Lemma word={w} /> <span className="muted">{w.tr.slice(0, 3).join(", ")}</span>
                  </button>
                  <span className="small muted">{w.lv}{isHard(srs, w.id) ? " · zor" : ""}</span>
                  <Speak text={displayLemma(w)} />
                  {started ? <span className="small muted tabnum">{masteryLabel(srs, w.id)}</span> : (
                    <button aria-pressed={wanted.has(w.id)} onClick={() => setSrs(toggleWanted(srs, w.id))}>{wanted.has(w.id) ? "Eklendi" : "Ekle"}</button>
                  )}
                </div>
                {open === w.id && !wide ? <WordDetails word={w} table /> : null}
              </li>
            );
          })}
        </ul>
      )}
      {!idle && found.length > limit ? <button onClick={() => setLimit(limit + PAGE)}>Daha fazla göster</button> : null}
      {wide ? (
        <Side>
          {shown ? (
            <section aria-live="polite" key={shown.id}><div className="side-lemma"><Lemma word={shown} /> <Speak text={displayLemma(shown)} /></div><WordDetails word={shown} table /></section>
          ) : (
            <section><h3>Kelime ayrıntısı</h3><p className="muted">Bir kelimeye tıkla: anlamı, fiilse çekimi, örnek cümleleri ve kelime ailesi burada açılır.</p></section>
          )}
        </Side>
      ) : null}
    </>
  );
}
