import { useEffect, useState } from "react";
import type { Grade } from "ts-fsrs";
import {
  buildQueue, dayKey, grade, Rating, streak,
  type QueueItem, type SrsState,
} from "../lib/srs";
import type { Settings } from "../lib/storage";
import { Lemma, WordDetails } from "./WordDetails";
import { Stamp } from "./Pen";
import { Speak } from "./Speak";
import { displayLemma } from "../data/vocab";
import { speak } from "../lib/speech";
import { addXp, XP } from "../lib/xp";

// Kart bir kez çalışılır; puan, kelimenin Test'e ne zaman ve nasıl gireceğini belirler.
const BUTTONS: { r: Grade; label: string; key: string; note: string }[] = [
  { r: Rating.Again, label: "Tekrar", key: "1", note: "birazdan yine" },
  { r: Rating.Hard, label: "Zor", key: "2", note: "zorlandım" },
  { r: Rating.Good, label: "İyi", key: "3", note: "yarın testte" },
  { r: Rating.Easy, label: "Kolay", key: "4", note: "3 gün sonra testte" },
];
const EXTRA_NEW = 5;
/** Bu sayıdan az kart puanlamış kullanıcıya puanların anlamı gösterilir. */
const HINT_UNTIL = 30;

/** Kısayollar, odak bir form alanında ya da düğmedeyse devreye girmez. */
function isInteractive(el: EventTarget | null) {
  return el instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(el.tagName);
}

interface Snapshot { srs: SrsState; queue: QueueItem[]; done: number }

export function Review(props: {
  settings: Settings;
  srs: SrsState;
  setSrs: (s: SrsState) => void;
  onDone: () => void;
  onWrite: () => void;
  onTest: () => void;
}) {
  const { settings, srs, setSrs } = props;
  // Kuyruk oturum başında bir kez kurulur; "Tekrar" alan kart sona eklenir.
  const [queue, setQueue] = useState<QueueItem[]>(() =>
    buildQueue(srs, settings.levels, settings.newPerDay));
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const [extra, setExtra] = useState(0);
  const [prev, setPrev] = useState<Snapshot | null>(null);
  const item = queue[0];
  const total = done + queue.length;
  const reviewedEver = Object.values(srs.reviewsByDay).reduce((a, b) => a + b, 0);

  function answer(r: Grade) {
    if (!item) return;
    setPrev({ srs, queue, done });
    setSrs(grade(srs, item.word.id, item.dir, r));
    addXp(XP.card);
    setQueue((q) => (r === Rating.Again ? [...q.slice(1), { ...q[0], isNew: false }] : q.slice(1)));
    setFlipped(false);
    setDone((d) => d + 1);
  }

  function undo() {
    if (!prev) return;
    setSrs(prev.srs);
    addXp(-XP.card);
    setQueue(prev.queue);
    setDone(prev.done);
    setFlipped(true);
    setPrev(null);
  }

  /** Günlük sınırın üstüne yeni kelime ekler. */
  function moreNew() {
    const n = extra + EXTRA_NEW;
    setExtra(n);
    setQueue(buildQueue(srs, settings.levels, settings.newPerDay + n));
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isInteractive(e.target) && (e.key === " " || e.key === "Enter")) return;
      if (e.key === " " && item && !flipped) {
        e.preventDefault();
        setFlipped(true);
      } else if (e.key.toLowerCase() === "s" && item) {
        speak(displayLemma(item.word));
      } else if (e.key.toLowerCase() === "z" && prev) {
        undo();
      } else if (flipped) {
        const b = BUTTONS.find((b) => b.key === e.key);
        if (b) { e.preventDefault(); answer(b.r); }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const undoButton = prev ? (
    <button className="link small" onClick={undo}>Geri al <kbd>Z</kbd></button>
  ) : null;

  if (!item) {
    return (
      <>
        <header className="page-head"><h2>{done ? "Bugünkü kelimeler bitti" : "Bugün yeni kart kalmadı"}</h2></header>
        <div className="finish" style={{ marginTop: 20 }}>
          {done ? <Stamp note={`${done} kart`} land /> : null}
          <div>
            <div className="recap">
              <div><b>{done}</b><span className="small muted">bu oturumda</span></div>
              <div><b>{srs.reviewsByDay[dayKey(new Date())] ?? 0}</b><span className="small muted">bugün toplam</span></div>
              <div><b>{streak(srs)}</b><span className="small muted">gün seri</span></div>
            </div>
            <p className="small muted">
              Bu kelimeler artık Test'te: 3 ayrı günde hatasız bildiğin kelime temize çekilir.
            </p>
            <div className="row start">
              <button className="primary" onClick={props.onDone}>Bugün'e dön</button>
              {srs.newIntroduced[dayKey(new Date())] ? <button onClick={props.onTest}>Bugünkü kelimeleri test et</button> : null}
              <button onClick={moreNew}>{EXTRA_NEW} yeni kelime daha</button>
              <button onClick={props.onWrite}>Cümle yaz</button>
              {undoButton}
            </div>
          </div>
        </div>
      </>
    );
  }

  const w = item.word;
  return (
    <>
      <div className="progress" role="progressbar" aria-label="Oturum ilerlemesi"
        aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <span style={{ width: `${total ? (100 * done) / total : 0}%` }} />
      </div>
      <div className="topline">
        <b>Kartlar</b>
        <span>{w.lv}</span>
        <span>Almanca → Türkçe</span>
        {item.isNew ? <span className="badge new">yeni</span> : null}
        <span className="spacer" />
        {undoButton}
        <span aria-live="polite">Kalan: {queue.length}</span>
      </div>
      <div className="card" key={`${w.id}|${item.dir}|${done}`}>
        <div><Lemma word={w} /> <Speak text={displayLemma(w)} /></div>
        <div aria-live="polite" style={{ display: "contents" }}>
          {flipped ? (
            <div className="reveal">
              <hr />
              <WordDetails word={w} />
            </div>
          ) : null}
        </div>
      </div>
      <div className="actions">
        {!flipped ? (
          <button className="primary wide" onClick={() => setFlipped(true)}>
            Cevabı göster <kbd>Boşluk</kbd>
          </button>
        ) : (
          <div className="grades">
            {BUTTONS.map((b) => (
              <button key={b.r} className={`grade g${b.r}`} onClick={() => answer(b.r)}>
                {b.label}
                <span className="small">{b.note} · {b.key}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {flipped && reviewedEver < HINT_UNTIL ? (
        <p className="hint small muted" style={{ marginInline: "auto" }}>
          Ne kadar kolay hatırladığını seç. "Tekrar" ve "Zor" kelimeyi Test'teki zorlandıklarına da ekler.
        </p>
      ) : null}
    </>
  );
}
