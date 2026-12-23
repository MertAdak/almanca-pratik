import { useEffect, useMemo, useRef, useState } from "react";
import type { Word } from "../data/vocab";
import { articlesOf } from "../lib/answer";
import { markWeak, type SrsState } from "../lib/srs";
import type { Settings } from "../lib/storage";
import { Stamp } from "../components/Pen";
import { Side, SideStats, SideWords } from "../components/Side";
import { loadGameStats, pickGameWords, recordRound } from "./pick";
import { addXp, XP } from "../lib/xp";

const ARTS = ["der", "die", "das"] as const;
type Art = (typeof ARTS)[number];
const KEYS: Record<string, Art> = { ArrowLeft: "der", ArrowDown: "die", ArrowRight: "das", "1": "der", "2": "die", "3": "das" };
const LIVES = 3;
const START_MS = 5000, MIN_MS = 1800, SPEEDUP = 0.95;
/** Doğruda kısa bir duraklama; yanlışta kırmızı kalemle yazılan doğruyu okumak için 2 saniye. */
const FEEDBACK_OK_MS = 700, FEEDBACK_BAD_MS = 2000;

/** Yalnızca tek artikelli isimler (der/das gibi çiftler bu oyunda belirsiz olur). */
const single = (w: Word) => articlesOf(w).length === 1;

export function ArticleRain(props: { settings: Settings; srs: SrsState; setSrs: (s: SrsState) => void; onBack: () => void }) {
  const [round, setRound] = useState(0);
  const words = useMemo(() => pickGameWords(props.srs, props.settings.levels, 80, single), [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [ms, setMs] = useState(START_MS);
  const [feedback, setFeedback] = useState<{ ok: boolean; picked?: Art } | null>(null);
  const [missed, setMissed] = useState<Word[]>([]);
  const [promoted, setPromoted] = useState(0);
  const [over, setOver] = useState<{ record: boolean } | null>(null);
  const srsRef = useRef(props.srs);
  srsRef.current = props.srs;

  const w = words[i % Math.max(1, words.length)];
  const right = w ? (articlesOf(w)[0] as Art) : "der";

  function answer(picked?: Art) {
    if (!w || feedback || over) return;
    const ok = picked === right;
    setFeedback({ ok, picked });
    if (ok) {
      setScore((s) => s + 1);
      setMs((m) => Math.max(MIN_MS, Math.round(m * SPEEDUP)));
    } else {
      const next = markWeak(srsRef.current, w.id);
      if (next !== srsRef.current) { setPromoted((n) => n + 1); props.setSrs(next); }
      setMissed((xs) => (xs.some((x) => x.id === w.id) ? xs : [...xs, w]));
    }
    const livesLeft = ok ? lives : lives - 1;
    if (!ok) setLives(livesLeft);
    setTimeout(() => {
      setFeedback(null);
      if (livesLeft <= 0) {
        addXp(XP.gameRound + (ok ? score + 1 : score) * XP.point);
        setOver({ record: recordRound("rain", ok ? score + 1 : score, false) });
      } else {
        setI((n) => n + 1);
      }
    }, ok ? FEEDBACK_OK_MS : FEEDBACK_BAD_MS);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const a = KEYS[e.key];
      if (!a || over) return;
      e.preventDefault();
      answer(a);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function restart() {
    setRound((r) => r + 1);
    setI(0); setScore(0); setLives(LIVES); setMs(START_MS); setFeedback(null); setMissed([]); setPromoted(0); setOver(null);
  }

  if (!words.length) {
    return <p className="muted">Bu seviyelerde artikelli isim bulunamadı. Bugün sayfasından başka bir seviye seç.</p>;
  }

  const best = loadGameStats().best.rain;
  return (
    <>
      <div className="topline">
        <b>Artikel yağmuru</b>
        <span>Kelime yere düşmeden artikelini seç</span>
        <span className="spacer" />
        <button className="link" onClick={props.onBack}>Oyunlara dön</button>
      </div>

      {over ? (
        <div className="finish" style={{ marginTop: 18 }}>
          {score > 0 ? <Stamp note={`${score} doğru`} land /> : null}
          <div>
            <h2 style={{ margin: 0 }}>{over.record ? "Yeni rekor!" : "Oyun bitti"}</h2>
            <p className="muted">{score} doğru.{best != null && !over.record ? ` En iyin: ${best}.` : ""}</p>
            {missed.length ? (
              <div className="small">
                <p className="muted" style={{ marginBottom: 6 }}>Kaçırdıkların{promoted ? ` (çalıştığın ${promoted} tanesi tekrar kartlarında öne alındı)` : ""}:</p>
                <ul className="missed">
                  {missed.map((m) => (
                    <li key={m.id} lang="de"><span className={`art-${articlesOf(m)[0]}`}><b>{articlesOf(m)[0]}</b> {m.l}</span> <span className="muted">· {m.tr[0]}</span></li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="row start">
              <button className="primary" onClick={restart}>Tekrar oyna</button>
              <button onClick={props.onBack}>Oyunlara dön</button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="rain" aria-live="polite">
            <div
              key={i}
              className={`drop${feedback ? " stopped" : ""}`}
              style={{ animationDuration: `${ms}ms` }}
              onAnimationEnd={(e) => { if (e.animationName === "fall" || e.animationName === "hold") answer(undefined); }}
            >
              <span className={`drop-body${feedback ? (feedback.ok ? " ok" : " bad") : ""}`}>
                <span className="drop-word" lang="de">
                  {feedback ? <b className={`drop-art art-${right}`}>{right} </b> : null}
                  <span className={feedback ? `art-${right}` : ""}>{w.l}</span>
                </span>
                {feedback && !feedback.ok ? <span className="pen-note drop-note">{feedback.picked ? `${feedback.picked} değil, ${right}` : `süre doldu: ${right}`}</span> : null}
              </span>
              <span className="drop-timer" style={{ animationDuration: `${ms}ms` }} />
            </div>
            <div className="ground" />
          </div>
          <div className="arts">
            {ARTS.map((a, k) => (
              <button key={a} className={`art-btn art-${a}${feedback?.picked === a ? (feedback.ok ? " hit" : " miss") : ""}`} onClick={() => answer(a)}>
                {a}<kbd>{["←", "↓", "→"][k]}</kbd>
              </button>
            ))}
          </div>
        </>
      )}
      <Side>
        <SideStats items={[
          [score, "doğru"],
          [<span className="lives" aria-label={`${lives} can`}>{"●".repeat(lives)}<span className="muted">{"○".repeat(LIVES - lives)}</span></span>, "can"],
          ...(best != null ? [[best, "en iyin"] as [number, string]] : []),
        ]} />
        {over ? null : <SideWords title="Kaçırdıkların" words={missed} />}
      </Side>
    </>
  );
}
