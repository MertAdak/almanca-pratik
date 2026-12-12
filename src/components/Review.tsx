import { useEffect, useMemo, useState } from "react";
import type { Grade } from "ts-fsrs";
import { buildQueue, grade, previewIntervals, Rating, type QueueItem, type SrsState } from "../lib/srs";
import type { Settings } from "../lib/storage";
import { displayLemma } from "../data/vocab";
import { Lemma, WordDetails } from "./WordDetails";

const BUTTONS: { r: Grade; label: string; key: string }[] = [
  { r: Rating.Again, label: "Tekrar", key: "1" },
  { r: Rating.Hard, label: "Zor", key: "2" },
  { r: Rating.Good, label: "İyi", key: "3" },
  { r: Rating.Easy, label: "Kolay", key: "4" },
];

function normalize(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

export function Review(props: { settings: Settings; srs: SrsState; setSrs: (s: SrsState) => void; onDone: () => void }) {
  const { settings, srs, setSrs } = props;
  // Kuyruk oturum başında bir kez kurulur; "Tekrar" alan kart sona eklenir.
  const [queue, setQueue] = useState<QueueItem[]>(() => buildQueue(srs, settings.levels, settings.newPerDay));
  const [flipped, setFlipped] = useState(false);
  const [typed, setTyped] = useState("");
  const [done, setDone] = useState(0);
  const item = queue[0];
  const intervals = useMemo(() => (item ? previewIntervals(srs, item.word.id, item.dir) : null), [item, srs]);

  function answer(r: Grade) {
    if (!item) return;
    setSrs(grade(srs, item.word.id, item.dir, r));
    setQueue((q) => (r === Rating.Again ? [...q.slice(1), { ...q[0], isNew: false }] : q.slice(1)));
    setFlipped(false);
    setTyped("");
    setDone((d) => d + 1);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.target as HTMLElement)?.tagName === "INPUT") {
        if (e.key === "Enter") setFlipped(true);
        return;
      }
      if (e.key === " ") {
        e.preventDefault();
        setFlipped(true);
      } else if (flipped) {
        const b = BUTTONS.find((b) => b.key === e.key);
        if (b) answer(b.r);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!item) {
    return (
      <div className="panel center">
        <h2>Bugünlük bitti</h2>
        <p>{done} kart çalıştın. Yarın vadesi gelen kartlar burada olacak.</p>
        <button onClick={props.onDone}>Ana sayfaya dön</button>
      </div>
    );
  }

  const w = item.word;
  const typedOk = typed && normalize(typed) === normalize(displayLemma(w));
  return (
    <div className="panel">
      <div className="topline muted small">
        <span>{w.lv}</span>
        <span>{item.dir === "de-tr" ? "Almanca → Türkçe" : "Türkçe → Almanca"}</span>
        {item.isNew ? <span className="badge new">yeni</span> : null}
        <span className="spacer" />
        <span>Kalan: {queue.length}</span>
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
                placeholder="Almancasını yaz (isimlerde artikeliyle) ve Enter"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
              />
            ) : null}
          </>
        )}
        {flipped ? (
          <>
            <hr />
            {item.dir === "tr-de" ? (
              <div>
                <Lemma word={w} />
                {typed ? <div className={typedOk ? "ok" : "bad"}>{typedOk ? "Doğru" : `Senin cevabın: ${typed}`}</div> : null}
              </div>
            ) : null}
            <WordDetails word={w} />
          </>
        ) : null}
      </div>
      {!flipped ? (
        <button className="primary wide" onClick={() => setFlipped(true)}>
          Cevabı göster (Boşluk)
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
  );
}
