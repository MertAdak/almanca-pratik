import { useEffect, useMemo, useState } from "react";
import type { Grade } from "ts-fsrs";
import {
  buildQueue, dayKey, formatSpan, grade, nextDue, previewIntervals, Rating, streak,
  type QueueItem, type SrsState,
} from "../lib/srs";
import type { Settings } from "../lib/storage";
import { displayLemma, type Word } from "../data/vocab";
import { Lemma, WordDetails } from "./WordDetails";

const BUTTONS: { r: Grade; label: string; key: string }[] = [
  { r: Rating.Again, label: "Tekrar", key: "1" },
  { r: Rating.Hard, label: "Zor", key: "2" },
  { r: Rating.Good, label: "İyi", key: "3" },
  { r: Rating.Easy, label: "Kolay", key: "4" },
];
const EXTRA_NEW = 5;
/** Bu sayıdan az kart puanlamış kullanıcıya puanların anlamı gösterilir. */
const HINT_UNTIL = 30;

function normalize(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Yazılı cevabı değerlendirir; artikel hatasını ayrıca söyler. */
function judge(typed: string, w: Word): { ok: boolean; msg: string } {
  const t = normalize(typed);
  if (t === normalize(displayLemma(w))) return { ok: true, msg: "Doğru" };
  if (w.p === "noun" && w.a) {
    const bare = t.replace(/^(der|die|das)\s+/, "");
    if (bare === normalize(w.l)) return { ok: false, msg: t === bare ? `Artikel eksik: ${w.a}` : `Artikel yanlış: ${w.a}` };
  }
  return { ok: false, msg: `Senin cevabın: ${typed.trim()}` };
}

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
}) {
  const { settings, srs, setSrs } = props;
  // Kuyruk oturum başında bir kez kurulur; "Tekrar" alan kart sona eklenir.
  const [queue, setQueue] = useState<QueueItem[]>(() => buildQueue(srs, settings.levels, settings.newPerDay));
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
    setPrev({ srs, queue, done });
    setSrs(grade(srs, item.word.id, item.dir, r));
    setQueue((q) => (r === Rating.Again ? [...q.slice(1), { ...q[0], isNew: false }] : q.slice(1)));
    setFlipped(false);
    setTyped("");
    setDone((d) => d + 1);
  }

  function undo() {
    if (!prev) return;
    setSrs(prev.srs);
    setQueue(prev.queue);
    setDone(prev.done);
    setFlipped(true);
    setPrev(null);
  }

  function moreNew() {
    const n = extra + EXTRA_NEW;
    setExtra(n);
    setQueue(buildQueue(srs, settings.levels, settings.newPerDay + n));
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
      <div className="panel center">
        <h2>Bugünlük bitti</h2>
        <div className="recap">
          <div><b>{done}</b><span className="small muted">bu oturumda</span></div>
          <div><b>{srs.reviewsByDay[dayKey(new Date())] ?? 0}</b><span className="small muted">bugün toplam</span></div>
          <div><b>{streak(srs)}</b><span className="small muted">gün seri</span></div>
        </div>
        <p className="small muted" style={{ margin: "8px auto" }}>
          {next ? `Sıradaki kart ${formatSpan(next - Date.now())} sonra gelecek.` : "Vadesi gelecek kart yok."}
        </p>
        <div className="row">
          <button className="primary" onClick={moreNew}>{EXTRA_NEW} yeni kelime daha</button>
          <button onClick={props.onWrite}>Cümle yaz</button>
          <button onClick={props.onDone}>Ana sayfa</button>
        </div>
        {undoButton ? <div className="row">{undoButton}</div> : null}
      </div>
    );
  }

  const w = item.word;
  const verdict = typed ? judge(typed, w) : null;
  return (
    <div className="panel">
      <div className="progress" role="progressbar" aria-label="Oturum ilerlemesi"
        aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <span style={{ width: `${total ? (100 * done) / total : 0}%` }} />
      </div>
      <div className="topline muted small">
        <span>{w.lv}</span>
        <span>{item.dir === "de-tr" ? "Almanca → Türkçe" : "Türkçe → Almanca"}</span>
        {item.isNew ? <span className="badge new">yeni</span> : null}
        <span className="spacer" />
        {undoButton}
        <span aria-live="polite">Kalan: {queue.length}</span>
      </div>
      <div className="card">
        {item.dir === "de-tr" ? (
          <Lemma word={w} />
        ) : (
          <>
            <div className="meaning big">{w.tr.join(", ")}</div>
            {!flipped ? (
              <input
                autoFocus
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
            <>
              <hr />
              {item.dir === "tr-de" ? (
                <div>
                  <Lemma word={w} />
                  {verdict ? <div className={`verdict ${verdict.ok ? "ok" : "bad"}`}>{verdict.msg}</div> : null}
                </div>
              ) : null}
              <WordDetails word={w} showMeaning={item.dir === "de-tr"} />
            </>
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
    </div>
  );
}
