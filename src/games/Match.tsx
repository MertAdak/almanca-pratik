import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { displayLemma, type Word } from "../data/vocab";
import { markWeak, type SrsState } from "../lib/srs";
import type { Settings } from "../lib/storage";
import { articleClass } from "../components/WordDetails";
import { Stamp } from "../components/Pen";
import { Side, SideStats, SideWords } from "../components/Side";
import { loadGameStats, pickGameWords, recordRound } from "./pick";
import { addXp, XP } from "../lib/xp";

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

interface Line { id: string; d: string; head: string; bad?: boolean }

/** Defterde kalemle çekilmiş gibi hafif kavisli bir ok; kavis kelimeye göre sabit. */
function arrow(id: string, x1: number, y1: number, x2: number, y2: number, bad = false): Line {
  const h = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
  const wob = (h % 13) - 6;
  const dx = x2 - x1;
  const d = `M ${x1} ${y1} C ${x1 + dx * 0.45} ${y1 + wob}, ${x2 - dx * 0.45} ${y2 - wob}, ${x2} ${y2}`;
  const head = `M ${x2 - 9} ${y2 - 5} L ${x2} ${y2} L ${x2 - 9} ${y2 + 5}`;
  return { id, d, head, bad };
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
  const [wrong, setWrong] = useState<{ de: string; tr: string } | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const deRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const trRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [lines, setLines] = useState<Line[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [missed, setMissed] = useState<Set<string>>(new Set());
  // Kartı olan (çalışılmış) ve gerçekten öne alınan kelimeler.
  const [promoted, setPromoted] = useState<Set<string>>(new Set());
  const [start, setStart] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [result, setResult] = useState<{ sec: number; record: boolean } | null>(null);
  // Son ok çizilirken süre durur; sonuç ekranı ok görüldükten sonra gelir.
  const [finishing, setFinishing] = useState(false);

  // Eşleşen her çiftin arasına mürekkeple, yanlış denemeye kırmızı kalemle ok çizilir.
  useLayoutEffect(() => {
    function measure() {
      const b = boardRef.current?.getBoundingClientRect();
      if (!b) return;
      const at = (deId: string, trId: string, bad = false) => {
        const L = deRefs.current[deId]?.getBoundingClientRect();
        const R = trRefs.current[trId]?.getBoundingClientRect();
        return L && R ? arrow(`${deId}-${trId}`, L.right - b.left + 4, L.top + L.height / 2 - b.top, R.left - b.left - 6, R.top + R.height / 2 - b.top, bad) : null;
      };
      const ls = [...matched].map((id) => at(id, id));
      if (wrong) ls.push(at(wrong.de, wrong.tr, true));
      setLines(ls.filter((l): l is Line => l !== null));
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [matched, wrong, words]);

  useEffect(() => {
    if (result || finishing) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [result, finishing]);

  function restart() {
    setRound((r) => r + 1);
    setSel(null); setMatched(new Set()); setWrong(null); setFinishing(false); setMistakes(0); setMissed(new Set()); setPromoted(new Set());
    setStart(Date.now()); setNow(Date.now()); setResult(null);
  }

  function pick(side: "de" | "tr", id: string) {
    if (matched.has(id) || result || finishing) return;
    if (!sel || sel.side === side) { setSel({ side, id }); return; }
    if (sel.id === id) {
      const next = new Set(matched).add(id);
      setMatched(next);
      setSel(null);
      if (next.size === words.length) {
        const sec = Math.round((Date.now() - start) / 1000);
        setFinishing(true);
        setNow(start + sec * 1000);
        addXp(XP.gameRound + words.length * XP.point);
        setTimeout(() => setResult({ sec, record: recordRound("match", sec, true) }), 900);
      }
    } else {
      // Yanlış: Almanca tarafındaki kelime tekrara öne alınır.
      const deId = side === "de" ? id : sel.id;
      setWrong({ de: deId, tr: side === "tr" ? id : sel.id });
      setMistakes((m) => m + 1);
      setMissed((s) => new Set(s).add(deId));
      const next = markWeak(props.srs, deId);
      if (next !== props.srs) { setPromoted((s) => new Set(s).add(deId)); props.setSrs(next); }
      setSel(null);
      setTimeout(() => setWrong(null), 650);
    }
  }

  const best = loadGameStats().best.match;
  const cls = (side: "de" | "tr", id: string) =>
    `tile${matched.has(id) ? " matched" : ""}${sel?.side === side && sel.id === id ? " selected" : ""}${wrong && (side === "de" ? wrong.de : wrong.tr) === id ? " wrong" : ""}`;

  if (words.length < 2) {
    return <p className="muted">Bu seviyelerde oyun için yeterli kelime yok. Bugün sayfasından başka bir seviye seç.</p>;
  }

  return (
    <>
      <div className="topline">
        <b>Eşleştirme</b>
        <span>Almanca kelimeyi Türkçe anlamıyla eşleştir</span>
        <span className="spacer" />
        <button className="link" onClick={props.onBack}>Oyunlara dön</button>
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
        <div className="match" ref={boardRef}>
          <svg className="arrows" aria-hidden>
            {lines.map((l) => (
              <g key={l.id} className={l.bad ? "bad" : ""}>
                <path className="arrow-line" d={l.d} pathLength={1} />
                <path className="arrow-head" d={l.head} />
              </g>
            ))}
          </svg>
          <div className="col" aria-label="Almanca">
            {words.map((w) => (
              <button key={w.id} ref={(el) => { deRefs.current[w.id] = el; }} className={cls("de", w.id)} disabled={matched.has(w.id)} onClick={() => pick("de", w.id)}>
                <span className={articleClass(w)} lang="de">{displayLemma(w)}</span>
              </button>
            ))}
          </div>
          <div className="col" aria-label="Türkçe">
            {right.map((w) => (
              <button key={w.id} ref={(el) => { trRefs.current[w.id] = el; }} className={cls("tr", w.id)} disabled={matched.has(w.id)} onClick={() => pick("tr", w.id)}>
                {w.tr[0]}
              </button>
            ))}
          </div>
        </div>
      )}
      <Side>
        <SideStats items={[
          [fmt(Math.round(((result ? start + result.sec * 1000 : now) - start) / 1000)), "süre"],
          [mistakes, "hata"],
          ...(best != null ? [[fmt(best), "en iyin"] as [string, string]] : []),
        ]} />
        <SideWords title="Karıştırdıkların" words={words.filter((w) => missed.has(w.id))} />
      </Side>
    </>
  );
}
