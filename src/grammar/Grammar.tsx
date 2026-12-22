import { useState } from "react";
import data from "../data/grammar.json";
// Ayrıntılı anlatımlar: scripts/gen_lessons.mjs ile Claude kullanılarak üretildi.
import lessonData from "../data/grammar_lessons.json";
import { browserKV, load, save } from "../lib/storage";
import { addXp, XP } from "../lib/xp";
import { shuffle } from "../lib/shuffle";
import { answerGrammar, dueGrammar, suggestTopic } from "../lib/grammar";
import type { Submission } from "../lib/store";
import type { SrsState } from "../lib/srs";

type Topic = (typeof data.topics)[number];

export interface Lesson {
  sections: { heading: string; text: string; table: string[][]; examples: { de: string; tr: string }[] }[];
  mistakes: { wrong: string; right: string; why: string }[];
  summary: string[];
}
const LESSONS = lessonData as Record<string, Lesson>;

function Table({ rows: [head, ...rows] }: { rows: string[][] }) {
  return (
    <table className="grammar-table">
      <thead><tr>{head.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
    </table>
  );
}

function LessonView({ lesson }: { lesson: Lesson }) {
  return (
    <>
      {lesson.sections.map((s) => (
        <section key={s.heading}>
          <h3>{s.heading}</h3>
          {s.text.split("\n").filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
          {s.table.length > 1 ? <Table rows={s.table} /> : null}
          <ul className="examples">
            {s.examples.map((e) => (
              <li key={e.de}><div lang="de">{e.de}</div><div className="muted small">{e.tr}</div></li>
            ))}
          </ul>
        </section>
      ))}
      <h3>Sık yapılan hatalar</h3>
      <ul className="examples">
        {lesson.mistakes.map((m) => (
          <li key={m.wrong}>
            <div lang="de"><s>{m.wrong}</s> → <b>{m.right}</b></div>
            <div className="muted small">{m.why}</div>
          </li>
        ))}
      </ul>
      <h3>Özet</h3>
      <ul>{lesson.summary.map((s) => <li key={s}>{s}</li>)}</ul>
    </>
  );
}

export const loadGrammarBest = () => load<Record<string, number>>(browserKV, "grammar", {});

type Question = Topic["questions"][number];
interface SrsProps { srs: SrsState; setSrs: (s: SrsState) => void }

/** review: vadesi gelen yanlışlar; konu skoru kaydedilmez. */
function Quiz({ title, entries, review, onBack, srs, setSrs }: SrsProps & {
  title: string; entries: { topicId: string; question: Question }[]; review?: boolean; onBack: () => void;
}) {
  // Şıkların ilki doğrudur; ekranda karıştırılır.
  const [items] = useState(() => shuffle(entries).map(({ topicId, question: q }) => ({ ...q, topicId, answer: q.options[0], options: shuffle(q.options) })));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const q = items[i];

  function pick(o: string) {
    if (picked) return;
    setPicked(o);
    if (o === q.answer) setScore((s) => s + 1);
    const next = answerGrammar(srs, q.topicId, q.text, o === q.answer);
    if (next !== srs) setSrs(next);
  }
  function next() {
    if (i + 1 >= items.length) {
      if (!review) {
        const best = loadGrammarBest();
        const id = entries[0].topicId;
        save(browserKV, "grammar", { ...best, [id]: Math.max(score, best[id] ?? 0) });
      }
      addXp(XP.gameRound + score * XP.point);
    }
    setI(i + 1);
    setPicked(null);
  }

  if (!q) {
    return (
      <>
        <header className="page-head"><h2>{title}</h2></header>
        <p>{items.length} sorudan {score} doğru.</p>
        <button className="primary" onClick={onBack}>Konulara dön</button>
      </>
    );
  }
  return (
    <>
      <div className="topline"><b>{title}</b><span className="spacer" /><span className="tabnum">{i + 1}/{items.length} · Doğru: {score}</span></div>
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

export function Grammar({ srs, setSrs, subs }: SrsProps & { subs: Submission[] }) {
  const [open, setOpen] = useState<Topic | null>(null);
  const [quiz, setQuiz] = useState(false);
  const [review, setReview] = useState<{ topicId: string; question: Question }[] | null>(null);
  if (review) return <Quiz title="Yanlışların" entries={review} review onBack={() => setReview(null)} srs={srs} setSrs={setSrs} />;
  if (open && quiz) {
    const entries = open.questions.map((question) => ({ topicId: open.id, question }));
    return <Quiz title={open.title} entries={entries} onBack={() => setQuiz(false)} srs={srs} setSrs={setSrs} />;
  }
  if (open) {
    const lesson = LESSONS[open.id];
    const actions = (
      <div className="row start">
        <button className="primary" onClick={() => setQuiz(true)}>{open.questions.length} soruyu çöz</button>
        <button onClick={() => setOpen(null)}>Konulara dön</button>
      </div>
    );
    return (
      <article className="lesson">
        <header className="page-head"><h2>{open.title}</h2><span className="date">{open.level}</span></header>
        <p>{open.intro}</p>
        <Table rows={open.table} />
        <ul lang="de">{open.examples.map((e) => <li key={e}>{e}</li>)}</ul>
        {lesson ? <>{actions}<LessonView lesson={lesson} /></> : null}
        {actions}
      </article>
    );
  }
  const best = loadGrammarBest();
  const due = dueGrammar(srs, data.topics);
  const tip = suggestTopic(subs);
  const suggested = data.topics.find((t) => t.id === tip?.topicId);
  return (
    <>
      <header className="page-head"><h2>Gramer</h2></header>
      <p className="meta">Konu anlatımı, ardından 10 soru. İnternet ve API gerekmez. Yanlış yaptığın sorular tekrar listene girer.</p>
      {due.length ? (
        <button className="primary" onClick={() => setReview(due.slice(0, 10))}>Yanlışlarını tekrar et ({due.length})</button>
      ) : null}
      {tip && suggested ? (
        <p className="small">
          Önerilen: <button className="link" onClick={() => setOpen(suggested)}>{suggested.title}</button> — son cümlelerinde {tip.count} {tip.type.replace(/_/g, " ")} hatası.
        </p>
      ) : null}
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
    </>
  );
}
