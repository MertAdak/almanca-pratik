import { useEffect, useMemo, useState } from "react";
import type { Grade } from "ts-fsrs";
import {
  buildQueue, dayKey, formatSpan, grade, nextDue, previewIntervals, Rating, streak,
  type QueueItem, type SrsState,
} from "../lib/srs";
import type { Settings } from "../lib/storage";
import { judgeAnswer } from "../lib/answer";
import { isNewWord } from "../lib/plan";
import { Lemma, WordDetails } from "./WordDetails";
import { Stamp } from "./Pen";
import { Speak } from "./Speak";
import { displayLemma } from "../data/vocab";
import { speak } from "../lib/speech";
import { addXp, XP } from "../lib/xp";

/** all: bugünkü tüm kartlar; due: tekrar ve ters kartlar; new: yeni kelimeler. */
export type ReviewMode = "all" | "due" | "new";
const MODE_FILTER: Record<ReviewMode, (q: QueueItem) => boolean> = {
  all: () => true,
  due: (q) => !isNewWord(q),
  new: isNewWord,
};
const MODE_TITLE: Record<ReviewMode, string> = { all: "Kartlar", due: "Tekrar kartları", new: "Yeni kelimeler" };

const BUTTONS: { r: Grade; label: string; key: string }[] = [
  { r: Rating.Again, label: "Tekrar", key: "1" },
  { r: Rating.Hard, label: "Zor", key: "2" },
  { r: Rating.Good, label: "İyi", key: "3" },
  { r: Rating.Easy, label: "Kolay", key: "4" },
];
const EXTRA_NEW = 5;
/** Bu sayıdan az kart puanlamış kullanıcıya puanların anlamı gösterilir. */
const HINT_UNTIL = 30;

/** Kısayollar, odak bir form alanında ya da düğmedeyse devreye girmez. */
function isInteractive(el: EventTarget | null) {
  return el instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(el.tagName);
}

interface Snapshot { srs: SrsState; queue: QueueItem[]; done: number; typed: string }

export function Review(props: {
  settings: Settings;
  srs: SrsState;
  setSrs: (s: SrsState) => void;
  mode: ReviewMode;
  onDone: () => void;
  onWrite: () => void;
}) {
  const { settings, srs, setSrs } = props;
  // Kuyruk oturum başında bir kez kurulur; "Tekrar" alan kart sona eklenir.
  const [queue, setQueue] = useState<QueueItem[]>(() =>
    buildQueue(srs, settings.levels, settings.newPerDay).filter(MODE_FILTER[props.mode]));
  const [flipped, setFlipped] = useState(false);
  const [typed, setTyped] = useState("");
  const [done, setDone] = useState(0);
  const [extra, setExtra] = useState(0);
  const [prev, setPrev] = useState<Snapshot | null>(null);
  const item = queue[0];
  const intervals = useMemo(() => (item ? previewIntervals(srs, item.word.id, item.dir) : null), [item, srs]);
  const total = done + queue.length;
  const reviewedEver = useMemo(() => Object.values(srs.reviewsByDay).reduce((a, b) => a + b, 0), [srs]);

  function answer(r: Grade) {
    if (!item) return;
    setPrev({ srs, queue, done, typed });
    setSrs(grade(srs, item.word.id, item.dir, r));
    addXp(XP.card);
    setQueue((q) => (r === Rating.Again ? [...q.slice(1), { ...q[0], isNew: false }] : q.slice(1)));
    setFlipped(false);
    setTyped("");
    setDone((d) => d + 1);
  }

  function undo() {
    if (!prev) return;
    setSrs(prev.srs);
    addXp(-XP.card);
    setQueue(prev.queue);
    setDone(prev.done);
    setTyped(prev.typed);
    setFlipped(true);
    setPrev(null);
  }

  /** Sadece yeni DE→TR kelime ekler; günlük TR→DE sınırını büyütmez. */
  function moreNew() {
    const n = extra + EXTRA_NEW;
    setExtra(n);
    const base = buildQueue(srs, settings.levels, settings.newPerDay).filter(MODE_FILTER[props.mode]);
    const has = new Set(base.map((q) => `${q.word.id}|${q.dir}`));
    const fresh = buildQueue(srs, settings.levels, settings.newPerDay + n)
      .filter((q) => q.isNew && q.dir === "de-tr" && !has.has(`${q.word.id}|${q.dir}`));
    setQueue([...base, ...fresh]);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement)?.tagName === "INPUT") {
        if (e.key === "Enter") {
          e.preventDefault();
          setFlipped(true);
        }
        return;
      }
      if (isInteractive(e.target) && (e.key === " " || e.key === "Enter")) return;
      if (e.key === " " && item && !flipped) {
        e.preventDefault();
        setFlipped(true);
      } else if (e.key.toLowerCase() === "s" && item && (flipped || item.dir === "de-tr")) {
        speak(displayLemma(item.word));
      } else if (e.key.toLowerCase() === "z" && prev) {
        undo();
      } else if (flipped) {
        const b = BUTTONS.find((b) => b.key === e.key);
        // preventDefault: rakam, sonraki kartın otomatik odaklanan kutusuna yazılmasın.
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
    const next = nextDue(srs, settings.levels);
    return (
      <>
        <header className="page-head"><h2>{done ? `${MODE_TITLE[props.mode]} bitti` : "Burada kart kalmadı"}</h2></header>
        <div className="finish" style={{ marginTop: 20 }}>
          {done ? <Stamp note={`${done} kart`} land /> : null}
          <div>
            <div className="recap">
              <div><b>{done}</b><span className="small muted">bu oturumda</span></div>
              <div><b>{srs.reviewsByDay[dayKey(new Date())] ?? 0}</b><span className="small muted">bugün toplam</span></div>
              <div><b>{streak(srs)}</b><span className="small muted">gün seri</span></div>
            </div>
            <p className="small muted">
              {next ? `Sıradaki kart ${formatSpan(next - Date.now())} sonra gelecek.` : "Vadesi gelecek kart yok."}
            </p>
            <div className="row start">
              <button className="primary" onClick={props.onDone}>Bugün'e dön</button>
              {props.mode !== "due" ? <button onClick={moreNew}>{EXTRA_NEW} yeni kelime daha</button> : null}
              <button onClick={props.onWrite}>Cümle yaz</button>
              {undoButton}
            </div>
          </div>
        </div>
      </>
    );
  }

  const w = item.word;
  const verdict = typed.trim() ? judgeAnswer(typed, w) : null;
  return (
    <>
      <div className="progress" role="progressbar" aria-label="Oturum ilerlemesi"
        aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <span style={{ width: `${total ? (100 * done) / total : 0}%` }} />
      </div>
      <div className="topline">
        <b>{MODE_TITLE[props.mode]}</b>
        <span>{w.lv}</span>
        <span>{item.dir === "de-tr" ? "Almanca → Türkçe" : "Türkçe → Almanca"}</span>
        {item.isNew ? <span className="badge new">yeni</span> : null}
        <span className="spacer" />
        {undoButton}
        <span aria-live="polite">Kalan: {queue.length}</span>
      </div>
      <div className="card" key={`${w.id}|${item.dir}|${done}`}>
        {item.dir === "de-tr" ? (
          <div><Lemma word={w} /> <Speak text={displayLemma(w)} /></div>
        ) : (
          <>
            <div className="meaning big">{w.tr.join(", ")}</div>
            {!flipped ? (
              <input
                autoFocus
                lang="de"
                aria-label="Almancası"
                placeholder="Almancasını yaz (isimlerde artikeliyle)"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
              />
            ) : null}
          </>
        )}
        <div aria-live="polite" style={{ display: "contents" }}>
          {flipped ? (
            <div className="reveal">
              <hr />
              {item.dir === "tr-de" ? (
                <div>
                  <Lemma word={w} /> <Speak text={displayLemma(w)} />
                  {verdict ? (
                    verdict.ok ? <div className="verdict ok">{verdict.msg}</div> : (
                      <div className="pen-line write">
                        <s lang="de">{typed.trim()}</s> <span className="pen-note pen">{verdict.msg.startsWith("Senin") ? "yanlış" : verdict.msg}</span>
                      </div>
                    )
                  ) : null}
                </div>
              ) : null}
              <WordDetails word={w} showMeaning={item.dir === "de-tr"} />
            </div>
          ) : null}
        </div>
      </div>
      <div className="actions">
        {!flipped ? (
          <button className="primary wide" onClick={() => setFlipped(true)}>
            Cevabı göster <kbd>{item.dir === "tr-de" ? "Enter" : "Boşluk"}</kbd>
          </button>
        ) : (
          <div className="grades">
            {BUTTONS.map((b) => (
              <button key={b.r} className={`grade g${b.r}`} onClick={() => answer(b.r)}>
                {b.label}
                <span className="small">{intervals?.[b.r]} · {b.key}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {flipped && reviewedEver < HINT_UNTIL ? (
        <p className="hint small muted" style={{ marginInline: "auto" }}>
          Ne kadar kolay hatırladığını seç. Altındaki süre, kartın bir sonraki gelişi.
        </p>
      ) : null}
    </>
  );
}
