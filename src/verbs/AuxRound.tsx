import { useEffect, useMemo, useState } from "react";
import type { Word } from "../data/vocab";
import { markWeak, type SrsState } from "../lib/srs";
import type { Settings } from "../lib/storage";
import { AUX_VERBS } from "../lib/verbs";
import { Lemma } from "../components/WordDetails";
import { Side, SideStats, SideWords } from "../components/Side";
import { Stamp } from "../components/Pen";
import { loadGameStats, recordRound } from "../games/pick";
import { addXp, XP } from "../lib/xp";

const ROUND = 15;
/** Doğruda kısa bir duraklama; yanlışta kullanıcı Boşluk/Enter ya da "Devam" ile geçer. */
const OK_MS = 700;
type Aux = "haben" | "sein";
const SHORT: Record<Aux, string> = { haben: "hat", sein: "ist" };

/** Yanlış cevapta kırmızı kalemle hatırlatılan kural. */
const RULE: Record<Aux, string> = {
  sein: "yer değiştirme ya da durum değişikliği → sein",
  haben: "nesne alan ya da hareket/değişim bildirmeyen fiil → haben",
};

function pickRound(levels: string[]): Word[] {
  // Önce seçili seviyeler; sein'lı fiiller az olduğu için tura en az üçte biri sein girer.
  const pool = AUX_VERBS.filter((w) => levels.includes(w.lv));
  const src = pool.length >= ROUND ? pool : AUX_VERBS;
  const shuffle = (xs: Word[]) => [...xs].sort(() => Math.random() - 0.5);
  const sein = shuffle(src.filter((w) => w.v?.aux === "sein")).slice(0, Math.ceil(ROUND / 3));
  const haben = shuffle(src.filter((w) => w.v?.aux === "haben")).slice(0, ROUND - sein.length);
  return shuffle([...sein, ...haben]);
}

export function AuxRound(props: { settings: Settings; srs: SrsState; setSrs: (s: SrsState) => void; onBack: () => void }) {
  const [round, setRound] = useState(0);
  const words = useMemo(() => pickRound(props.settings.levels), [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; picked: Aux } | null>(null);
  const [missed, setMissed] = useState<Word[]>([]);
  const [over, setOver] = useState<{ record: boolean } | null>(null);
  const w = words[i];
  const right = (w?.v?.aux ?? "haben") as Aux;

  function answer(picked: Aux) {
    if (!w || feedback || over) return;
    const ok = picked === right;
    setFeedback({ ok, picked });
    const nextScore = ok ? score + 1 : score;
    if (ok) setScore(nextScore);
    else {
      setMissed((xs) => [...xs, w]);
      const s = markWeak(props.srs, w.id, new Date(), "verb-forms");
      if (s !== props.srs) props.setSrs(s);
    }
    if (ok) setTimeout(() => advance(nextScore), OK_MS);
  }

  /** Sonraki fiile geç (yanlıştan sonra kullanıcı ister). */
  function advance(currentScore = score) {
    setFeedback(null);
    if (i + 1 >= words.length) {
      addXp(XP.gameRound + currentScore * XP.point);
      setOver({ record: recordRound("aux", currentScore, false) });
    }
    else setI(i + 1);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (over) return;
      // Yanlış cevaptan sonra düzeltme okunana kadar bekle: Boşluk ya da Enter ile devam.
      if (feedback && !feedback.ok) {
        if (e.key === " " || e.key === "Enter") { e.preventDefault(); advance(); }
        return;
      }
      const a: Aux | undefined = e.key === "ArrowLeft" || e.key === "1" ? "haben" : e.key === "ArrowRight" || e.key === "2" ? "sein" : undefined;
      if (!a || over) return;
      e.preventDefault();
      answer(a);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function restart() {
    setRound((r) => r + 1);
    setI(0); setScore(0); setFeedback(null); setMissed([]); setOver(null);
  }

  const best = loadGameStats().best.aux;
  if (over) {
    return (
      <>
        <header className="page-head"><h2>{over.record ? "Yeni rekor!" : "Tur bitti"}</h2></header>
        <div className="finish" style={{ marginTop: 20 }}>
          {score ? <Stamp note={`${score}/${words.length}`} land /> : null}
          <div>
            <p className="muted">{words.length} fiilden {score} doğru.{best != null && !over.record ? ` En iyin: ${best}.` : ""}</p>
            {missed.length ? (
              <div className="small">
                <p className="muted" style={{ marginBottom: 6 }}>Karıştırdıkların:</p>
                <ul className="missed">
                  {missed.map((m) => <li key={m.id} lang="de"><b>{SHORT[(m.v?.aux ?? "haben") as Aux]}</b> {m.v?.p2} <span className="muted">· {m.tr[0]}</span></li>)}
                </ul>
              </div>
            ) : null}
            <div className="row start">
              <button className="primary" onClick={restart}>Tekrar oyna</button>
              <button onClick={props.onBack}>Fiillere dön</button>
            </div>
          </div>
        </div>
      </>
    );
  }
  if (!w) return <p className="muted">Bu seviyelerde yardımcı fiili doğrulanmış fiil yok.</p>;

  return (
    <>
      <div className="progress" role="progressbar" aria-label="Tur ilerlemesi" aria-valuemin={0} aria-valuemax={words.length} aria-valuenow={i}>
        <span style={{ width: `${(100 * i) / words.length}%` }} />
      </div>
      <div className="topline">
        <b>haben mi sein mi?</b>
        <span>Perfekt'te hangi yardımcı fiil?</span>
        <span className="spacer" />
        <button className="link" onClick={props.onBack}>Fiillere dön</button>
      </div>
      <div className="card" key={w.id}>
        <Lemma word={w} />
        <div className="meaning">{w.tr.slice(0, 3).join(", ")}</div>
        <p className={`aux-line${feedback ? (feedback.ok ? " ok" : " bad") : ""}`} lang="de">
          er/sie <span className="aux-slot">{feedback ? SHORT[right] : "___"}</span> {w.v?.p2}
        </p>
        {feedback && !feedback.ok ? <p className="pen-note write-note" style={{ margin: 0 }}>{SHORT[feedback.picked]} değil, {SHORT[right]}: {RULE[right]}</p> : null}
      </div>
      <div className="arts aux-btns">
        {(["haben", "sein"] as Aux[]).map((a, k) => (
          <button key={a} className={`art-btn${feedback?.picked === a ? (feedback.ok ? " hit" : " miss") : ""}`} onClick={() => answer(a)}>
            {a} <span className="small muted">({SHORT[a]})</span><kbd>{k ? "→" : "←"}</kbd>
          </button>
        ))}
      </div>
      {feedback && !feedback.ok ? (
        <div className="actions">
          <button className="primary wide" autoFocus onClick={() => advance()}>Devam <kbd>Boşluk</kbd></button>
        </div>
      ) : null}
      <Side>
        <SideStats items={[[`${i + 1}/${words.length}`, "sıra"], [score, "doğru"], ...(best != null ? [[best, "en iyin"] as [number, string]] : [])]} />
        <SideWords title="Karıştırdıkların" words={missed} detail={(m) => <span lang="de">{SHORT[(m.v?.aux ?? "haben") as Aux]} {m.v?.p2}</span>} />
      </Side>
    </>
  );
}
