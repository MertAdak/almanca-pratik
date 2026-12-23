import { useMemo, useRef, useState } from "react";
import type { Word } from "../data/vocab";
import { markWeak, type SrsState } from "../lib/srs";
import type { Settings } from "../lib/storage";
import { checkPreterite, isIrregular, PERSONS, VERBS, type FormCheck, type Person } from "../lib/verbs";
import { Lemma } from "../components/WordDetails";
import { Side, SideStats } from "../components/Side";
import { Stamp } from "../components/Pen";
import { loadGameStats, recordRound } from "../games/pick";
import { addXp, XP } from "../lib/xp";

const ROUND = 4;
const SPECIAL = new Set(["sein", "werden", "haben", "können", "müssen", "dürfen", "sollen", "wollen", "mögen", "wissen"]);

/** Tuzaklı fiil: t/d ile biten kök (fandest, fandet), s/ß/z ile biten (aßest), sein/werden/modaller. */
function isTricky(w: Word): boolean {
  const t = (w.v?.pt ?? "").split(" ")[0];
  return SPECIAL.has(w.l) || (isIrregular(w) && /[tdsßxz]$/.test(t));
}

function pickRound(levels: string[]): Word[] {
  const shuffle = (xs: Word[]) => [...xs].sort(() => Math.random() - 0.5);
  const pool = VERBS.filter((w) => levels.includes(w.lv) && isIrregular(w));
  const tricky = shuffle(pool.filter(isTricky)).slice(0, 2);
  const special = shuffle(VERBS.filter((w) => SPECIAL.has(w.l))).slice(0, 1);
  const rest = shuffle(pool.filter((w) => !tricky.includes(w) && !special.includes(w)));
  const unique = [...new Map([...tricky, ...special, ...rest].map((w) => [w.id, w])).values()];
  return shuffle(unique.slice(0, ROUND));
}

const ALL: Person[] = [0, 1, 2, 3, 4, 5];

export function TableRound(props: { settings: Settings; srs: SrsState; setSrs: (s: SrsState) => void; onBack: () => void }) {
  const [round, setRound] = useState(0);
  const words = useMemo(() => pickRound(props.settings.levels), [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState<string[]>(["", "", "", "", "", ""]);
  const [checked, setChecked] = useState<FormCheck[] | null>(null);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState<{ record: boolean } | null>(null);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const w = words[i];
  const total = words.length * 6;

  function check() {
    if (!w || checked) return;
    const res = ALL.map((p) => checkPreterite(w, p, typed[p]));
    setChecked(res);
    setScore((s) => s + res.filter((r) => r.ok).length);
    if (res.some((r) => !r.ok)) {
      const next = markWeak(props.srs, w.id, new Date(), "verb-forms");
      if (next !== props.srs) props.setSrs(next);
    }
  }

  function next() {
    if (i + 1 >= words.length) {
      addXp(XP.gameRound + score * XP.point);
      setOver({ record: recordRound("table", score, false) });
      return;
    }
    setI(i + 1);
    setTyped(["", "", "", "", "", ""]);
    setChecked(null);
  }

  function restart() {
    setRound((r) => r + 1);
    setI(0); setTyped(["", "", "", "", "", ""]); setChecked(null); setScore(0); setOver(null);
  }

  const best = loadGameStats().best.table;
  if (over) {
    return (
      <>
        <header className="page-head"><h2>{over.record ? "Yeni rekor!" : "Tablo turu bitti"}</h2></header>
        <div className="finish" style={{ marginTop: 20 }}>
          {score ? <Stamp note={`${score}/${total}`} land /> : null}
          <div>
            <p className="muted">{total} çekimden {score} doğru.{best != null && !over.record ? ` En iyin: ${best}/${total}.` : ""}</p>
            <div className="row start">
              <button className="primary" onClick={restart}>Tekrar oyna</button>
              <button onClick={props.onBack}>Fiillere dön</button>
            </div>
          </div>
        </div>
      </>
    );
  }
  if (!w) return <p className="muted">Bu seviyelerde düzensiz fiil bulunamadı.</p>;

  return (
    <>
      <div className="progress" role="progressbar" aria-label="Tur ilerlemesi" aria-valuemin={0} aria-valuemax={words.length} aria-valuenow={i}>
        <span style={{ width: `${(100 * i) / words.length}%` }} />
      </div>
      <div className="topline">
        <b>Präteritum tablosu</b>
        <span>Altı kişinin hepsini yaz</span>
        <span className="spacer" />
        <button className="link" onClick={props.onBack}>Fiillere dön</button>
      </div>
      <div className="card" key={w.id}>
        <Lemma word={w} />
        <div className="meaning">{w.tr.slice(0, 3).join(", ")}</div>
        <form className="forms" onSubmit={(e) => { e.preventDefault(); if (checked) next(); else check(); }}>
          {ALL.map((p) => (
            <label key={p} className="form-row">
              <span className="form-label" lang="de">{PERSONS[p]}</span>
              {!checked ? (
                <input
                  ref={(el) => { refs.current[p] = el; }}
                  autoFocus={p === 0}
                  lang="de"
                  value={typed[p]}
                  onChange={(e) => setTyped((t) => t.map((x, k) => (k === p ? e.target.value : x)))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && p < 5) { e.preventDefault(); refs.current[p + 1]?.focus(); }
                  }}
                />
              ) : checked[p].ok ? (
                <span lang="de"><b>{typed[p].trim()}</b> <span className="verdict ok">doğru</span></span>
              ) : (
                <span className="pen-line write" lang="de" style={{ margin: 0 }}>
                  {typed[p].trim() ? <s>{typed[p].trim()}</s> : null}
                  <span className="pen">{checked[p].expected}</span>
                </span>
              )}
            </label>
          ))}
          <button type="submit" className="sr-only">{checked ? "Sonraki fiil" : "Kontrol et"}</button>
        </form>
      </div>
      <div className="actions">
        {!checked ? (
          <button className="primary wide" onClick={check}>Kontrol et <kbd>Enter</kbd></button>
        ) : (
          <button className="primary wide" onClick={next} autoFocus>
            {i + 1 >= words.length ? "Sonucu gör" : "Sonraki fiil"} <kbd>Enter</kbd>
          </button>
        )}
      </div>
      <Side>
        <SideStats items={[[`${i + 1}/${words.length}`, "fiil"], [`${score}/${total}`, "doğru"], ...(best != null ? [[best, "en iyin"] as [number, string]] : [])]} />
        <section>
          <h3>Ekler</h3>
          <details><summary>Takılırsan aç</summary><p lang="de">ich – · du -st · er/sie/es – · wir -en · ihr -t · sie/Sie -en</p><p className="muted">Kök t, d ya da s ile bitiyorsa araya e girebilir: du fandest, ihr fandet.</p></details>
        </section>
      </Side>
    </>
  );
}
