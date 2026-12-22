// Test sekmesi: çalışılan kelimeleri istendiği kadar tekrar ettirir. FSRS puanlamaz, yanlışları öne alır.
import { useEffect, useMemo, useState } from "react";
import { WordDetails } from "../components/WordDetails";
import { WORDS, WORDS_BY_ID, type Word } from "../data/vocab";
import { judgeAnswer, type Verdict } from "../lib/answer";
import { buildQuiz, choices, nextQueue, optionLabel, studiedWords, type Question, recordQuiz } from "../lib/quiz";
import { Speak } from "../components/Speak";
import { dayKey, markWeak, type SrsState } from "../lib/srs";
import { addXp, XP } from "../lib/xp";

const SIZES = [10, 20, 40];

interface Props { srs: SrsState; setSrs: (s: SrsState) => void; onCards: () => void }

function Session({ words, onRetry, onExit, ...props }: Props & { words: Word[]; onRetry: (w: Word[]) => void; onExit: () => void }) {
  const total = words.length * 3;
  const [queue, setQueue] = useState<Question[]>(() => buildQuiz(words));
  const [asked, setAsked] = useState(0);
  const [result, setResult] = useState<Verdict | null>(null);
  const [picked, setPicked] = useState("");
  const [typed, setTyped] = useState("");
  const [missed, setMissed] = useState<Set<string>>(new Set());
  const q = queue[0];
  const word = q ? WORDS_BY_ID.get(q.id)! : undefined;
  const options = useMemo(() => (word && q.stage < 2 ? choices(word, q.stage, WORDS) : []), [asked]); // eslint-disable-line react-hooks/exhaustive-deps

  function finish(v: Verdict) {
    if (!word) return;
    setResult(v);
    if (v.ok) return void addXp(XP.point);
    setMissed((m) => new Set(m).add(word.id));
    const next = markWeak(props.srs, word.id);
    if (next !== props.srs) props.setSrs(next);
  }

  function pick(o: Word) {
    if (result || !word) return;
    setPicked(o.id);
    finish({ ok: o.id === word.id, msg: o.id === word.id ? "Doğru" : "Yanlış" });
  }

  function next() {
    if (!result) return;
    const rest = nextQueue(queue, result.ok);
    if (!rest.length) recordQuiz(dayKey(new Date()));
    setQueue(rest);
    setAsked((n) => n + 1);
    setResult(null);
    setPicked("");
    setTyped("");
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const o = options[Number(e.key) - 1];
      if (o && !e.ctrlKey && !e.metaKey) pick(o);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!q || !word) {
    const wrong = words.filter((w) => missed.has(w.id));
    return (
      <>
        <header className="page-head"><h2>Test bitti</h2></header>
        <p>{words.length} kelime, {asked} soru. {wrong.length ? `${wrong.length} kelimede takıldın.` : "Hepsini ilk seferde bildin."}</p>
        {wrong.length ? <p className="small muted" lang="de">{wrong.map((w) => optionLabel(w, 1)).join(", ")}</p> : null}
        <div className="row start">
          {wrong.length ? <button className="primary" onClick={() => onRetry(wrong)}>Takıldıklarımı tekrar çöz</button> : null}
          <button className={wrong.length ? "" : "primary"} onClick={() => onRetry(words)}>Aynı testi tekrar çöz</button>
          <button onClick={onExit}>Yeni test</button>
        </div>
      </>
    );
  }

  const done = total - queue.length;
  return (
    <>
      <div className="progress" role="progressbar" aria-label="Test ilerlemesi" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <span style={{ width: `${(100 * done) / total}%` }} />
      </div>
      <div className="topline">
        <b>Test</b>
        <span>{q.stage === 0 ? "Anlamını seç" : q.stage === 1 ? "Almancasını seç" : "Almancasını yaz (isimse artikeliyle)"}</span>
        <span className="spacer" />
        <span className="tabnum">{done}/{total}</span>
      </div>
      <div className="card" key={asked}>
        <div className="meaning big" lang={q.stage === 0 ? "de" : "tr"}>{q.stage === 0 ? optionLabel(word, 1) : optionLabel(word, 0)}</div>
        {q.stage === 2 && !result ? (
          <form className="dictation" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) finish(judgeAnswer(typed, word)); }}>
            <input autoFocus lang="de" aria-label="Almancası" placeholder="Almancasını yaz, Enter" value={typed} onChange={(e) => setTyped(e.target.value)} />
          </form>
        ) : null}
        {result ? (
          <>
            <p className={`verdict ${result.ok ? "ok" : ""}`} role="status">
              {result.msg}{result.ok ? "" : <> · Doğrusu: <b>{q.stage === 0 ? optionLabel(word, 0) : optionLabel(word, 1)}</b></>}
            </p>
            <div><Speak text={optionLabel(word, 1)} /></div>
            <WordDetails word={word} />
          </>
        ) : null}
      </div>
      {q.stage < 2 ? (
        <div className="options actions">
          {options.map((o) => (
            <button key={o.id} lang={q.stage === 0 ? "tr" : "de"} className={result ? (o.id === word.id ? "right" : o.id === picked ? "wrong" : "") : ""} onClick={() => pick(o)}>
              {optionLabel(o, q.stage)}
            </button>
          ))}
        </div>
      ) : !result ? (
        <div className="actions"><button className="primary wide" onClick={() => finish(typed.trim() ? judgeAnswer(typed, word) : { ok: false, msg: "Bilemedin" })}>{typed.trim() ? "Kontrol et" : "Bilmiyorum"}</button></div>
      ) : null}
      {result ? <button className="primary wide" autoFocus onClick={next}>Sonraki</button> : null}
      <p className="hint small muted"><button className="link" onClick={onExit}>Testi bırak</button></p>
    </>
  );
}

export function Quiz(props: Props) {
  const studied = studiedWords(props.srs, WORDS);
  const [run, setRun] = useState<{ n: number; words: Word[] } | null>(null);
  const start = (words: Word[]) => setRun((r) => ({ n: (r?.n ?? 0) + 1, words }));
  if (run) return <Session key={run.n} {...props} words={run.words} onRetry={start} onExit={() => setRun(null)} />;
  return (
    <>
      <header className="page-head"><h2>Test</h2></header>
      <p className="meta">Çalıştığın kelimeler: önce anlamını seç, sonra Almancasını seç, en son yaz. İstediğin kadar tekrarlayabilirsin.</p>
      {studied.length ? (
        <>
          <p>{studied.length} çalışılmış kelimen var. En zorlandıkların önce gelir.</p>
          <div className="row start">
            {SIZES.filter((n) => n < studied.length).map((n) => (
              <button key={n} className="primary" onClick={() => start(studied.slice(0, n))}>{n} kelime</button>
            ))}
            <button onClick={() => start(studied)}>Hepsi ({studied.length})</button>
          </div>
        </>
      ) : (
        <>
          <p>Henüz çalışılmış kelimen yok. Önce Kartlar'da birkaç kelime çalış.</p>
          <button className="primary" onClick={props.onCards}>Kartlara git</button>
        </>
      )}
    </>
  );
}
