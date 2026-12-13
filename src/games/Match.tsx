import { useEffect, useMemo, useState } from "react";
import { displayLemma, type Word } from "../data/vocab";
import { markWeak, type SrsState } from "../lib/srs";
import type { Settings } from "../lib/storage";
import { articleClass } from "../components/WordDetails";
import { Stamp } from "../components/Pen";
import { loadGameStats, pickGameWords, recordRound } from "./pick";

const PAIRS = 6;

function newRound(srs: SrsState, settings: Settings): Word[] {
  // Aynı Türkçe anlam iki kez çıkmasın, yoksa eşleştirme belirsiz olur.
  const seen = new Set<string>();
  return pickGameWords(srs, settings.levels, PAIRS * 3).filter((w) => {
    const m = w.tr[0];
    if (!m || seen.has(m)) return false;
    seen.add(m);
    return true;
  }).slice(0, PAIRS);
}

function shuffled<T>(xs: T[]): T[] {
  return [...xs].sort(() => Math.random() - 0.5);
}

function fmt(sec: number) {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

export function Match(props: { settings: Settings; srs: SrsState; setSrs: (s: SrsState) => void; onBack: () => void }) {
  const [round, setRound] = useState(0);
  const words = useMemo(() => newRound(props.srs, props.settings), [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const right = useMemo(() => shuffled(words), [words]);
  const [sel, setSel] = useState<{ side: "de" | "tr"; id: string } | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [missed, setMissed] = useState<Set<string>>(new Set());
  // Kartı olan (çalışılmış) ve gerçekten öne alınan kelimeler.
  const [promoted, setPromoted] = useState<Set<string>>(new Set());
  const [start, setStart] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [result, setResult] = useState<{ sec: number; record: boolean } | null>(null);

  useEffect(() => {
    if (result) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [result]);

  function restart() {
    setRound((r) => r + 1);
    setSel(null); setMatched(new Set()); setWrong([]); setMistakes(0); setMissed(new Set()); setPromoted(new Set());
    setStart(Date.now()); setNow(Date.now()); setResult(null);
  }

  function pick(side: "de" | "tr", id: string) {
    if (matched.has(id) || result) return;
    if (!sel || sel.side === side) { setSel({ side, id }); return; }
    if (sel.id === id) {
      const next = new Set(matched).add(id);
      setMatched(next);
      setSel(null);
      if (next.size === words.length) {
        const sec = Math.round((Date.now() - start) / 1000);
        setResult({ sec, record: recordRound("match", sec, true) });
      }
    } else {
      // Yanlış: Almanca tarafındaki kelime tekrara öne alınır.
      const deId = side === "de" ? id : sel.id;
      setWrong([sel.id, id]);
      setMistakes((m) => m + 1);
      setMissed((s) => new Set(s).add(deId));
      const next = markWeak(props.srs, deId);
      if (next !== props.srs) { setPromoted((s) => new Set(s).add(deId)); props.setSrs(next); }
      setSel(null);
      setTimeout(() => setWrong([]), 450);
    }
  }

  const best = loadGameStats().best.match;
  const cls = (side: "de" | "tr", id: string) =>
    `tile${matched.has(id) ? " matched" : ""}${sel?.side === side && sel.id === id ? " selected" : ""}${wrong.includes(id) && sel === null ? " wrong" : ""}`;

  if (words.length < 2) {
    return <p className="muted">Bu seviyelerde oyun için yeterli kelime yok. Bugün sayfasından başka bir seviye seç.</p>;
  }

  return (
    <>
      <div className="topline">
        <b>Eşleştirme</b>
        <span>Almanca kelimeyi Türkçe anlamıyla eşleştir</span>
        <span className="spacer" />
        <span className="tabnum">{fmt(Math.round(((result ? start + result.sec * 1000 : now) - start) / 1000))}</span>
        <span>Hata: {mistakes}</span>
      </div>

      {result ? (
        <div className="finish" style={{ marginTop: 18 }}>
          <Stamp note={fmt(result.sec)} land />
          <div>
            <h2 style={{ margin: 0 }}>{result.record ? "Yeni rekor!" : "Bitti"}</h2>
            <p className="muted">
              {fmt(result.sec)} sürede, {mistakes} hatayla.{best != null && !result.record ? ` En iyin: ${fmt(best)}.` : ""}
            </p>
            {missed.size ? (
              <p className="small muted">
                Karıştırdıkların: {words.filter((w) => missed.has(w.id)).map(displayLemma).join(", ")}.
                {promoted.size ? ` Çalıştığın ${promoted.size} tanesi tekrar kartlarında öne alındı.` : ""}
              </p>
            ) : null}
            <div className="row start">
              <button className="primary" onClick={restart}>Tekrar oyna</button>
              <button onClick={props.onBack}>Oyunlara dön</button>
            </div>
          </div>
        </div>
      ) : (
        <div className="match">
          <div className="col" aria-label="Almanca">
            {words.map((w) => (
              <button key={w.id} className={cls("de", w.id)} disabled={matched.has(w.id)} onClick={() => pick("de", w.id)}>
                <span className={articleClass(w)} lang="de">{displayLemma(w)}</span>
              </button>
            ))}
          </div>
          <div className="col" aria-label="Türkçe">
            {right.map((w) => (
              <button key={w.id} className={cls("tr", w.id)} disabled={matched.has(w.id)} onClick={() => pick("tr", w.id)}>
                {w.tr[0]}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
