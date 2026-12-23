import { useEffect, useMemo, useRef, useState } from "react";
import type { Grade } from "ts-fsrs";
import type { Word } from "../data/vocab";
import { grade, previewIntervals, Rating, type QueueItem, type SrsState } from "../lib/srs";
import type { Settings } from "../lib/storage";
import { buildVerbQueue, checkVerbForms, isIrregular, PERSONS, VERB_NEW_PER_DAY, type Person, type VerbPrefs } from "../lib/verbs";
import { Lemma } from "../components/WordDetails";
import { Side, SideWords } from "../components/Side";
import { Stamp } from "../components/Pen";
import { addXp, XP } from "../lib/xp";

const BUTTONS: { r: Grade; label: string; key: string }[] = [
  { r: Rating.Again, label: "Tekrar", key: "1" },
  { r: Rating.Hard, label: "Zor", key: "2" },
  { r: Rating.Good, label: "İyi", key: "3" },
  { r: Rating.Easy, label: "Kolay", key: "4" },
];

function FormRow({ label, typed, ok, expected, hint }: { label: string; typed: string; ok: boolean; expected: string; hint?: string }) {
  return (
    <div className="form-row">
      <span className="form-label">{label}</span>
      {ok ? (
        <span lang="de"><b>{typed.trim() || expected}</b> <span className="verdict ok">doğru</span></span>
      ) : (
        <span className="pen-line write" lang="de" style={{ margin: 0 }}>
          {typed.trim() ? <s>{typed.trim()}</s> : null}
          <span className="pen">{expected}</span>
          {hint ? <span className="pen-note write-note small"> · {hint}</span> : null}
        </span>
      )}
    </div>
  );
}

export function VerbCards(props: {
  settings: Settings;
  srs: SrsState;
  setSrs: (s: SrsState) => void;
  prefs: VerbPrefs;
  onDone: () => void;
  onAux: () => void;
}) {
  const { srs, setSrs } = props;
  const [queue, setQueue] = useState<QueueItem[]>(() =>
    buildVerbQueue(srs, { levels: props.settings.levels, irregularOnly: props.prefs.irregularOnly, newPerDay: VERB_NEW_PER_DAY }));
  const [pt, setPt] = useState("");
  const [pf, setPf] = useState("");
  const [checked, setChecked] = useState(false);
  const [done, setDone] = useState(0);
  const pfRef = useRef<HTMLInputElement>(null);
  const [seen, setSeen] = useState<Word[]>([]);
  const item = queue[0];
  const w = item?.word;
  // Her kartta kişi rastgele değişir; böylece zamanla her fiil farklı eklerle yazılır.
  const person = useMemo(() => Math.floor(Math.random() * 6) as Person, [w?.id, done]); // eslint-disable-line react-hooks/exhaustive-deps
  const pron = PERSONS[person];
  const result = useMemo(() => (w && checked ? checkVerbForms(w, pt, pf, person) : null), [w, checked, pt, pf, person]);
  const intervals = useMemo(() => (item ? previewIntervals(srs, item.word.id, "verb-forms") : null), [item, srs]);
  const total = done + queue.length;

  function answer(r: Grade) {
    if (!item) return;
    setSrs(grade(srs, item.word.id, "verb-forms", r));
    addXp(XP.verbCard);
    setSeen((s) => [...s.filter((x) => x.id !== item.word.id), item.word]);
    setQueue((q) => (r === Rating.Again ? [...q.slice(1), { ...q[0], isNew: false }] : q.slice(1)));
    setPt(""); setPf(""); setChecked(false); setDone((d) => d + 1);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!checked || e.metaKey || e.ctrlKey) return;
      const b = BUTTONS.find((x) => x.key === e.key);
      if (b) { e.preventDefault(); answer(b.r); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const doneList = <SideWords title="Bu oturumda çalıştıkların" words={seen} detail={(x) => <span lang="de">{x.v?.pt} · {x.v?.pf}</span>} />;

  if (!item || !w) {
    return (
      <>
        <header className="page-head"><h2>{done ? "Fiil formları bitti" : "Bugün fiil kartı kalmadı"}</h2></header>
        <div className="finish" style={{ marginTop: 20 }}>
          {done ? <Stamp note={`${done} fiil`} land /> : null}
          <div>
            <p className="muted">Günde {VERB_NEW_PER_DAY} yeni fiil açılır; tekrarlar vakti gelince burada olur.</p>
            <div className="row start">
              <button className="primary" onClick={props.onDone}>Fiillere dön</button>
              <button onClick={props.onAux}>haben mi sein mi?</button>
            </div>
          </div>
        </div>
        <Side>{doneList}</Side>
      </>
    );
  }

  // Düzgün sayılan (hem Präteritum hem Perfekt doğru) cevapta İyi, değilse Tekrar önerilir.
  const suggested = result ? (result.pt.ok && result.pf.ok ? Rating.Good : Rating.Again) : null;
  return (
    <>
      <div className="progress" role="progressbar" aria-label="Oturum ilerlemesi" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <span style={{ width: `${total ? (100 * done) / total : 0}%` }} />
      </div>
      <div className="topline">
        <b>Fiil formları</b>
        <span>{w.lv}</span>
        {isIrregular(w) ? <span className="badge">düzensiz</span> : null}
        {item.isNew ? <span className="badge new">yeni</span> : null}
        <span className="spacer" />
        <span aria-live="polite">Kalan: {queue.length}</span>
      </div>
      <div className="card" key={`${w.id}|${done}`}>
        <Lemma word={w} />
        <div className="meaning">{w.tr.slice(0, 3).join(", ")}</div>
        <div className="person">Kişi: <b lang="de">{pron}</b></div>
        {!checked ? (
          <form className="forms" onSubmit={(e) => { e.preventDefault(); setChecked(true); }}>
            <label className="form-row">
              <span className="form-label">Präteritum</span>
              <input autoFocus lang="de" placeholder={`${pron} …`} value={pt} onChange={(e) => setPt(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); pfRef.current?.focus(); } }} />
            </label>
            <label className="form-row">
              <span className="form-label">Perfekt</span>
              <input ref={pfRef} lang="de" placeholder={`${pron} … (haben/sein + Partizip II)`} value={pf} onChange={(e) => setPf(e.target.value)} />
            </label>
            <button type="submit" className="sr-only">Kontrol et</button>
          </form>
        ) : result ? (
          <div className="reveal forms" aria-live="polite">
            <FormRow label={`Präteritum · ${pron}`} typed={pt} {...result.pt} />
            <FormRow label={`Perfekt · ${pron}`} typed={pf} {...result.pf} />
            {w.v?.g ? <p className="small muted" style={{ margin: 0 }}>Bu fiilde haben/sein kuralla tahmin edildi; emin değilsen sözlüğe bak.</p> : null}
          </div>
        ) : null}
      </div>
      <div className="actions">
        {!checked ? (
          <button className="primary wide" onClick={() => setChecked(true)}>Kontrol et <kbd>Enter</kbd></button>
        ) : (
          <div className="grades">
            {BUTTONS.map((b) => (
              <button key={b.r} className={`grade${suggested === b.r ? " rec" : ""}`} onClick={() => answer(b.r)}>
                <span>{b.label}<span className="small">{intervals?.[b.r]}</span></span><kbd>{b.key}</kbd>
              </button>
            ))}
          </div>
        )}
      </div>
      <Side>
        <section>
          <h3>Präteritum ekleri</h3>
          <p className="small muted">Düzensiz fiilde ich ve er/sie eksizdir.</p>
          <dl className="scores" lang="de">
            {PERSONS.map((p, k) => <div key={p} aria-current={k === person || undefined}><dt>{p}</dt><dd>{["–", "-st", "–", "-en", "-t", "-en"][k]}</dd></div>)}
          </dl>
        </section>
        {doneList}
      </Side>
    </>
  );
}
