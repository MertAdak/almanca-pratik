import { useMemo, useState } from "react";
import type { SrsState } from "../lib/srs";
import { browserKV, load, save, type Settings } from "../lib/storage";
import { AUX_VERBS, buildVerbQueue, DEFAULT_VERB_PREFS, isIrregular, VERB_NEW_PER_DAY, VERBS, type VerbPrefs } from "../lib/verbs";
import { loadGameStats } from "../games/pick";
import { AuxRound } from "./AuxRound";
import { VerbCards } from "./VerbCards";
import { TableRound } from "./TableRound";
import { Patterns } from "./Patterns";
import { TransformRound } from "./TransformRound";
import type { Submission } from "../lib/store";
import { Side } from "../components/Side";
import { PatternKey } from "./Patterns";
import { PATTERN_GROUPS } from "../lib/patterns";

export const loadVerbPrefs = () => load<VerbPrefs>(browserKV, "verbPrefs", DEFAULT_VERB_PREFS);

export function Verbs(props: {
  settings: Settings;
  srs: SrsState;
  setSrs: (s: SrsState) => void;
  apiKey: string;
  addSubmission: (s: Submission) => void;
  start?: "cards";
}) {
  const [mode, setMode] = useState<"home" | "cards" | "aux" | "table" | "patterns" | "transform">(props.start ?? "home");
  const [prefs, setPrefsState] = useState<VerbPrefs>(loadVerbPrefs);
  const setPrefs = (p: VerbPrefs) => { save(browserKV, "verbPrefs", p); setPrefsState(p); };
  const { settings, srs } = props;

  const queue = useMemo(
    () => buildVerbQueue(srs, { levels: settings.levels, irregularOnly: prefs.irregularOnly, newPerDay: VERB_NEW_PER_DAY }),
    [srs, settings.levels, prefs.irregularOnly],
  );
  const pool = useMemo(
    () => VERBS.filter((w) => settings.levels.includes(w.lv) && (!prefs.irregularOnly || isIrregular(w))).length,
    [settings.levels, prefs.irregularOnly],
  );

  if (mode === "cards") return <VerbCards {...props} prefs={prefs} onDone={() => setMode("home")} onAux={() => setMode("aux")} />;
  if (mode === "aux") return <AuxRound {...props} onBack={() => setMode("home")} />;
  if (mode === "table") return <TableRound {...props} onBack={() => setMode("home")} />;
  if (mode === "patterns") return <Patterns {...props} onBack={() => setMode("home")} />;
  if (mode === "transform") return <TransformRound {...props} onBack={() => setMode("home")} />;

  const due = queue.filter((q) => !q.isNew).length;
  const fresh = queue.length - due;
  const { aux: auxBest, table: tableBest } = loadGameStats().best;
  return (
    <>
      <header className="page-head"><h2>Fiiller</h2></header>
      <p className="meta">Präteritum ve Perfekt. Seçili seviyeler: {settings.levels.join(", ")} · {pool} fiil</p>
      <label className="toggle">
        <input type="checkbox" checked={prefs.irregularOnly} onChange={(e) => setPrefs({ ...prefs, irregularOnly: e.target.checked })} />
        <span>Sadece düzensiz fiiller <span className="small muted">(ging, brachte, kannte…)</span></span>
      </label>
      <ol className="plan" style={{ marginTop: 14 }}>
        <li className={`step${queue.length ? " now" : " done"}`}>
          <span className="n" aria-hidden>1</span>
          <span className="t">
            <b>Fiil formları</b>
            <span>{queue.length ? `${due ? `${due} tekrar` : ""}${due && fresh ? " · " : ""}${fresh ? `${fresh} yeni fiil` : ""}` : "Bugünlük bitti"} · her kartta farklı bir kişi için Präteritum ve Perfekt</span>
          </span>
          <span className="min">{queue.length ? `~${Math.ceil(queue.length * 0.7)} dk` : "bitti"}</span>
          {queue.length ? <button className="go" onClick={() => setMode("cards")}>Başla</button> : <span />}
        </li>
        <li className="step">
          <span className="n" aria-hidden>2</span>
          <span className="t">
            <b>haben mi sein mi?</b>
            <span>15 fiil, Perfekt'te hangi yardımcı fiil. ← haben, → sein. Yalnızca doğrulanmış {AUX_VERBS.length} fiil.</span>
          </span>
          <span className="min">{auxBest != null ? `En iyi: ${auxBest}/15` : ""}</span>
          <button onClick={() => setMode("aux")}>Oyna</button>
        </li>
        <li className="step">
          <span className="n" aria-hidden>3</span>
          <span className="t">
            <b>Präteritum tablosu</b>
            <span>4 düzensiz fiil, altı kişinin hepsi (ich … sie). Tuzaklı fiiller öncelikli: fandest, aßest, wart.</span>
          </span>
          <span className="min">{tableBest != null ? `En iyi: ${tableBest}/24` : ""}</span>
          <button onClick={() => setMode("table")}>Oyna</button>
        </li>
        <li className="step">
          <span className="n" aria-hidden>4</span>
          <span className="t">
            <b>Desen grupları</b>
            <span>Aynı ünlü değişimine uyan fiiller birlikte: finden – fand – gefunden, trinken – trank – getrunken.</span>
          </span>
          <span className="min">{PATTERN_GROUPS.length} desen</span>
          <button onClick={() => setMode("patterns")}>Aç</button>
        </li>
        <li className="step">
          <span className="n" aria-hidden>5</span>
          <span className="t">
            <b>Cümle dönüştürme</b>
            <span>Präsens bir cümleyi Perfekt'e çevir; Claude kontrol eder.</span>
          </span>
          <span className="min" />
          <button onClick={() => setMode("transform")}>Başla</button>
        </li>
      </ol>
      <Side>
        <section>
          <h3>En sık desenler</h3>
          <p className="muted">Düzensiz fiillerin çoğu birkaç ünlü desenine uyar.</p>
          <ul className="pattern-list">
            {PATTERN_GROUPS.slice(0, 6).map((g) => <li key={g.key}><PatternKey k={g.key} /><span lang="de">{g.examples[0]?.l} – {g.examples[0]?.v?.pt} – {g.examples[0]?.v?.p2}</span></li>)}
          </ul>
          <button onClick={() => setMode("patterns")}>Desenlere çalış</button>
        </section>
      </Side>
    </>
  );
}
