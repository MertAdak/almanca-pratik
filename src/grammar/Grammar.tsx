import { useState } from "react";
import data from "../data/grammar.json";
import { browserKV, load, save } from "../lib/storage";
import { addXp, XP } from "../lib/xp";
import { shuffle } from "../lib/shuffle";

type Topic = (typeof data.topics)[number];

export const loadGrammarBest = () => load<Record<string, number>>(browserKV, "grammar", {});

function Quiz({ topic, onBack }: { topic: Topic; onBack: () => void }) {
  // Şıkların ilki doğrudur; ekranda karıştırılır.
  const [items] = useState(() => shuffle(topic.questions).map((q) => ({ ...q, answer: q.options[0], options: shuffle(q.options) })));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const q = items[i];

  function pick(o: string) {
    if (picked) return;
    setPicked(o);
    if (o === q.answer) setScore((s) => s + 1);
  }
  function next() {
    if (i + 1 >= items.length) {
      const best = loadGrammarBest();
      save(browserKV, "grammar", { ...best, [topic.id]: Math.max(score, best[topic.id] ?? 0) });
      addXp(XP.gameRound + score * XP.point);
    }
    setI(i + 1);
    setPicked(null);
  }

  if (!q) {
    return (
      <>
        <header className="page-head"><h2>{topic.title}</h2></header>
        <p>{items.length} sorudan {score} doğru.</p>
        <button className="primary" onClick={onBack}>Konulara dön</button>
      </>
    );
  }
  return (
    <>
      <div className="topline"><b>{topic.title}</b><span className="spacer" /><span className="tabnum">{i + 1}/{items.length} · Doğru: {score}</span></div>
      <div className="card" key={i}>
        <div className="meaning" lang="de">{q.text}</div>
        {picked ? <p className="small" role="status">{picked === q.answer ? "Doğru. " : `Doğrusu: ${q.answer}. `}{q.why}</p> : null}
      </div>
      <div className="options actions">
        {q.options.map((o) => (
          <button key={o} lang="de" className={picked ? (o === q.answer ? "right" : o === picked ? "wrong" : "") : ""} onClick={() => pick(o)}>{o}</button>
        ))}
      </div>
      {picked ? <button className="primary wide" autoFocus onClick={next}>{i + 1 >= items.length ? "Sonucu gör" : "Sonraki"}</button> : null}
      <p className="hint small muted"><button className="link" onClick={onBack}>Konulara dön</button></p>
    </>
  );
}

export function Grammar() {
  const [open, setOpen] = useState<Topic | null>(null);
  const [quiz, setQuiz] = useState(false);
  if (open && quiz) return <Quiz topic={open} onBack={() => setQuiz(false)} />;
  if (open) {
    const [head, ...rows] = open.table;
    return (
      <>
        <header className="page-head"><h2>{open.title}</h2><span className="date">{open.level}</span></header>
        <p>{open.intro}</p>
        <table className="grammar-table">
          <thead><tr>{head.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
        </table>
        <ul lang="de">{open.examples.map((e) => <li key={e}>{e}</li>)}</ul>
        <div className="row start">
          <button className="primary" onClick={() => setQuiz(true)}>{open.questions.length} soruyu çöz</button>
          <button onClick={() => setOpen(null)}>Konulara dön</button>
        </div>
      </>
    );
  }
  const best = loadGrammarBest();
  return (
    <>
      <header className="page-head"><h2>Gramer</h2></header>
      <p className="meta">Kısa anlatım, ardından 10 soru. İnternet ve API gerekmez.</p>
      <ol className="plan">
        {data.topics.map((t, i) => (
          <li key={t.id} className="step">
            <span className="n" aria-hidden>{i + 1}</span>
            <span className="t"><b>{t.title}</b><span>{t.level}</span></span>
            <span className="min">{best[t.id] != null ? `En iyi: ${best[t.id]}/${t.questions.length}` : ""}</span>
            <button onClick={() => setOpen(t)}>Aç</button>
          </li>
        ))}
      </ol>
      <h3>Sırada</h3>
      <p className="small muted">{data.planned.map((p) => `${p.level} ${p.title}`).join(" · ")}</p>
    </>
  );
}
