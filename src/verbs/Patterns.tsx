import { useMemo, useRef, useState } from "react";
import type { Word } from "../data/vocab";
import { markWeak, type SrsState } from "../lib/srs";
import type { Settings } from "../lib/storage";
import { PATTERN_GROUPS, pickPatternRound, type PatternGroup } from "../lib/patterns";
import { checkPreterite, ER, type FormCheck } from "../lib/verbs";
import { Lemma } from "../components/WordDetails";
import { Stamp } from "../components/Pen";
import { Side } from "../components/Side";
import { recordRound } from "../games/pick";
import { addXp, XP } from "../lib/xp";

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ").replace(/ß/g, "ss");

/** Desenin üç biçimi tek satırda: finden – fand – gefunden. */
function Triple({ w }: { w: Word }) {
  return <span lang="de">{w.l} – {w.v?.pt} – {w.v?.p2}</span>;
}

/** Desen anahtarında hangi ünlü hangi biçime ait, vurgulu gösterilir. */
export function PatternKey({ k }: { k: string }) {
  return (
    <span className="pattern-key" aria-label={`Desen ${k}`}>
      {k.split("–").map((v, i) => <b key={i}>{v}</b>)}
    </span>
  );
}

function Round(props: { group: PatternGroup; settings: Settings; srs: SrsState; setSrs: (s: SrsState) => void; onBack: () => void }) {
  const [round, setRound] = useState(0);
  const words = useMemo(() => pickPatternRound(props.group, props.settings.levels), [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [pt, setPt] = useState("");
  const [p2, setP2] = useState("");
  const [res, setRes] = useState<{ pt: FormCheck; p2: FormCheck } | null>(null);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<Word[]>([]);
  const [over, setOver] = useState(false);
  const p2Ref = useRef<HTMLInputElement>(null);
  const w = words[i];
  const total = words.length * 2;

  function check() {
    if (!w || res) return;
    const r = { pt: checkPreterite(w, ER, pt), p2: { ok: norm(p2) === norm(w.v?.p2 ?? ""), expected: w.v?.p2 ?? "" } };
    setRes(r);
    setScore((s) => s + Number(r.pt.ok) + Number(r.p2.ok));
    if (!r.pt.ok || !r.p2.ok) {
      setMissed((m) => [...m, w]);
      const next = markWeak(props.srs, w.id, new Date(), "verb-forms");
      if (next !== props.srs) props.setSrs(next);
    }
  }

  function next() {
    if (i + 1 >= words.length) {
      recordRound("pattern", score, false);
      addXp(XP.gameRound + score * XP.point);
      setOver(true);
      return;
    }
    setI(i + 1); setPt(""); setP2(""); setRes(null);
  }

  function restart() {
    setRound((r) => r + 1);
    setI(0); setPt(""); setP2(""); setRes(null); setScore(0); setMissed([]); setOver(false);
  }

  const head = (
    <Side><section className="pattern-head">
      <h3>Desen</h3>
      <PatternKey k={props.group.key} />
      {/* Sorulan fiil örneklerde gösterilmez, yoksa cevap ekranda yazar. */}
      <span className="pattern-exs">
        {props.group.verbs.filter((e) => over || e.id !== w?.id).slice(0, 3).map((e) => <span key={e.id} className="pattern-ex"><Triple w={e} /></span>)}
      </span>
    </section></Side>
  );

  if (over) {
    return (
      <>
        {head}
        <div className="finish" style={{ marginTop: 20 }}>
          {score ? <Stamp note={`${score}/${total}`} land /> : null}
          <div>
            <h2 style={{ margin: 0 }}>Desen turu bitti</h2>
            <p className="muted">{total} biçimden {score} doğru.</p>
            {missed.length ? (
              <div className="small">
                <p className="muted" style={{ marginBottom: 6 }}>Karıştırdıkların:</p>
                <ul className="missed">{missed.map((m) => <li key={m.id}><Triple w={m} /></li>)}</ul>
              </div>
            ) : null}
            <div className="row start">
              <button className="primary" onClick={restart}>Tekrar oyna</button>
              <button onClick={props.onBack}>Desenlere dön</button>
            </div>
          </div>
        </div>
      </>
    );
  }
  if (!w) return null;

  return (
    <>
      <div className="progress" role="progressbar" aria-label="Tur ilerlemesi" aria-valuemin={0} aria-valuemax={words.length} aria-valuenow={i}>
        <span style={{ width: `${(100 * i) / words.length}%` }} />
      </div>
      <div className="topline">
        <b>Desen grubu</b>
        <span className="spacer" />
        <span className="tabnum">{i + 1}/{words.length} · Doğru: {score}/{total}</span>
        <button className="link" onClick={props.onBack}>Desenlere dön</button>
      </div>
      {head}
      <div className="card" key={w.id}>
        <Lemma word={w} />
        <div className="meaning">{w.tr.slice(0, 3).join(", ")}</div>
        <form className="forms" onSubmit={(e) => { e.preventDefault(); if (res) next(); else check(); }}>
          {(["pt", "p2"] as const).map((k) => (
            <label key={k} className="form-row">
              <span className="form-label">{k === "pt" ? "Präteritum (er)" : "Partizip II"}</span>
              {!res ? (
                <input
                  ref={k === "p2" ? p2Ref : undefined}
                  autoFocus={k === "pt"}
                  lang="de"
                  value={k === "pt" ? pt : p2}
                  onChange={(e) => (k === "pt" ? setPt : setP2)(e.target.value)}
                  onKeyDown={(e) => { if (k === "pt" && e.key === "Enter") { e.preventDefault(); p2Ref.current?.focus(); } }}
                />
              ) : res[k].ok ? (
                <span lang="de"><b>{(k === "pt" ? pt : p2).trim()}</b> <span className="verdict ok">doğru</span></span>
              ) : (
                <span className="pen-line write" lang="de" style={{ margin: 0 }}>
                  {(k === "pt" ? pt : p2).trim() ? <s>{(k === "pt" ? pt : p2).trim()}</s> : null}
                  <span className="pen">{res[k].expected}</span>
                </span>
              )}
            </label>
          ))}
          <button type="submit" className="sr-only">{res ? "Sonraki" : "Kontrol et"}</button>
        </form>
      </div>
      <div className="actions">
        {!res ? (
          <button className="primary wide" onClick={check}>Kontrol et <kbd>Enter</kbd></button>
        ) : (
          <button className="primary wide" onClick={next} autoFocus>{i + 1 >= words.length ? "Sonucu gör" : "Sonraki fiil"} <kbd>Enter</kbd></button>
        )}
      </div>
    </>
  );
}

export function Patterns(props: { settings: Settings; srs: SrsState; setSrs: (s: SrsState) => void; onBack: () => void }) {
  const [group, setGroup] = useState<PatternGroup | null>(null);
  if (group) return <Round {...props} group={group} onBack={() => setGroup(null)} />;
  return (
    <>
      <header className="page-head"><h2>Desen grupları</h2></header>
      <p className="meta">
        Düzensiz fiillerin çoğu birkaç ünlü desenine uyar: mastar – Präteritum – Partizip II. Bir deseni öğrenince
        grubundaki fiiller de kolaylaşır.
      </p>
      <ol className="plan two">
        {PATTERN_GROUPS.map((g) => (
          <li key={g.key} className="step pattern-step">
            <PatternKey k={g.key} />
            <span className="t">
              <b>{g.examples.map((e) => e.l).join(", ")}</b>
              <span>{g.examples[0] ? <Triple w={g.examples[0]} /> : null}</span>
            </span>
            <span className="min">{g.verbs.length} fiil</span>
            <button onClick={() => setGroup(g)}>Çalış</button>
          </li>
        ))}
      </ol>
      <div className="row start"><button onClick={props.onBack}>Fiillere dön</button></div>
    </>
  );
}
