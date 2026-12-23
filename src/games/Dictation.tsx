import { useEffect, useMemo, useRef, useState } from "react";
import { displayLemma, type Word } from "../data/vocab";
import { VOICE_INSTALL, VOICE_UPGRADE } from "../lib/platform";
import { wordDiff, type DiffPart } from "../lib/diff";
import { markWeak, type SrsState } from "../lib/srs";
import { germanVoices, slowChunks } from "../lib/voices";
import { browserKV, load, save, type Settings } from "../lib/storage";
import { addXp, XP } from "../lib/xp";
import { Stamp } from "../components/Pen";
import { Side, SideStats, SideWords } from "../components/Side";
import { loadGameStats, pickGameWords, recordRound } from "./pick";

const ROUND = 10;
const SENTENCES = 4;

interface Item { word: Word; text: string; kind: "kelime" | "cümle" }

/** 6 kelime (isimler artikeliyle) + 4 kısa örnek cümle; sırası karışık. */
function makeRound(srs: SrsState, settings: Settings): Item[] {
  const short = (w: Word) => w.ex?.find((e) => e.de.split(/\s+/).length <= 9)?.de;
  const withSentence = pickGameWords(srs, settings.levels, SENTENCES, (w) => !!short(w));
  const used = new Set(withSentence.map((w) => w.id));
  const words = pickGameWords(srs, settings.levels, ROUND * 2).filter((w) => !used.has(w.id) && !/[/()]/.test(w.l));
  const items: Item[] = [
    ...withSentence.map((w) => ({ word: w, text: short(w)!, kind: "cümle" as const })),
    ...words.slice(0, ROUND - withSentence.length).map((w) => ({ word: w, text: displayLemma(w), kind: "kelime" as const })),
  ];
  return items.sort(() => Math.random() - 0.5);
}

/** Sistemdeki Almanca sesler (doğal olan önce) ve seçilen ses; liste geç yüklenebilir. */
function useGermanVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[] | undefined>(undefined);
  const [chosen, setChosen] = useState<string>(() => load(browserKV, "voicePick", ""));
  useEffect(() => {
    if (!("speechSynthesis" in window)) { setVoices([]); return; }
    const read = () => {
      const all = speechSynthesis.getVoices();
      if (all.length) setVoices(germanVoices(all));
    };
    read();
    speechSynthesis.addEventListener("voiceschanged", read);
    const t = setTimeout(() => setVoices((v) => v ?? []), 1500);
    return () => { speechSynthesis.removeEventListener("voiceschanged", read); clearTimeout(t); };
  }, []);
  const voice = voices === undefined ? undefined : voices.find((v) => v.voiceURI === chosen) ?? voices[0] ?? null;
  const choose = (uri: string) => { save(browserKV, "voicePick", uri); setChosen(uri); };
  return { voice, voices: voices ?? [], choose };
}

function DiffLine({ parts }: { parts: DiffPart[] }) {
  return (
    <p className="pen-line write" lang="de" style={{ margin: 0 }}>
      {parts.map((p, i) => (
        <span key={i}>
          {p.kind === "ok" ? p.text : p.kind === "wrong" ? <><s>{p.typed}</s><span className="pen">{p.expected}</span></> :
            p.kind === "missing" ? <span className="pen">{p.expected}</span> : <s>{p.typed}</s>}{" "}
        </span>
      ))}
    </p>
  );
}

export function Dictation(props: { settings: Settings; srs: SrsState; setSrs: (s: SrsState) => void; onBack: () => void }) {
  const { voice, voices, choose } = useGermanVoices();
  const [round, setRound] = useState(0);
  const items = useMemo(() => makeRound(props.srs, props.settings), [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState("");
  const [res, setRes] = useState<ReturnType<typeof wordDiff> | null>(null);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState<{ record: boolean } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const item = items[i];

  // Yeni okuma başlayınca ya da ekrandan çıkınca önceki yavaş okumanın devamı iptal edilir.
  const speakId = useRef(0);
  useEffect(() => () => { speakId.current++; window.speechSynthesis?.cancel(); }, []);

  function speak(slow = false) {
    if (!item || !voice) return;
    const id = ++speakId.current;
    speechSynthesis.cancel();
    const parts = slow ? slowChunks(item.text) : [item.text];
    const say = (n: number) => {
      const u = new SpeechSynthesisUtterance(parts[n]);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = slow ? 0.55 : 0.9;
      u.onend = () => { if (n + 1 < parts.length) setTimeout(() => { if (speakId.current === id) say(n + 1); }, 350); };
      speechSynthesis.speak(u);
    };
    say(0);
    inputRef.current?.focus();
  }

  // Her yeni öğede kendiliğinden bir kez okur.
  useEffect(() => { if (voice && item && !over) { const t = setTimeout(() => speak(), 250); return () => clearTimeout(t); } }, [voice, i, round]); // eslint-disable-line react-hooks/exhaustive-deps

  function check() {
    if (!item || res) return;
    const r = wordDiff(typed, item.text);
    setRes(r);
    if (r.ok) setScore((s) => s + 1);
    else {
      const next = markWeak(props.srs, item.word.id);
      if (next !== props.srs) props.setSrs(next);
    }
  }

  function next() {
    if (i + 1 >= items.length) {
      addXp(XP.gameRound + score * XP.point);
      setOver({ record: recordRound("dictation", score, false) });
      return;
    }
    setI(i + 1); setTyped(""); setRes(null);
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function restart() {
    setRound((r) => r + 1);
    setI(0); setTyped(""); setRes(null); setScore(0); setOver(null);
  }

  if (voice === undefined) return <p className="muted">Ses hazırlanıyor…</p>;
  if (voice === null) {
    return (
      <>
        <header className="page-head"><h2>Dinle-yaz</h2></header>
        <p>Bu bilgisayarda Almanca ses bulunamadı.</p>
        <p className="small muted">{VOICE_INSTALL} Sonra uygulamayı yeniden aç.</p>
        <button onClick={props.onBack}>Oyunlara dön</button>
      </>
    );
  }

  const best = loadGameStats().best.dictation;
  if (over) {
    return (
      <>
        <header className="page-head"><h2>{over.record ? "Yeni rekor!" : "Dinle-yaz bitti"}</h2></header>
        <div className="finish" style={{ marginTop: 20 }}>
          {score ? <Stamp note={`${score}/${items.length}`} land /> : null}
          <div>
            <p className="muted">{items.length} öğeden {score} doğru.{best != null && !over.record ? ` En iyin: ${best}.` : ""}</p>
            <div className="row start">
              <button className="primary" onClick={restart}>Tekrar oyna</button>
              <button onClick={props.onBack}>Oyunlara dön</button>
            </div>
          </div>
        </div>
      </>
    );
  }
  if (!item) return null;

  return (
    <>
      <div className="progress" role="progressbar" aria-label="Tur ilerlemesi" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={i}>
        <span style={{ width: `${(100 * i) / items.length}%` }} />
      </div>
      <div className="topline">
        <b>Dinle-yaz</b>
        <span>{item.kind === "cümle" ? "Cümleyi" : "Kelimeyi (isimse artikeliyle)"} duyduğun gibi yaz</span>
        <span className="spacer" />
        <button className="link" onClick={props.onBack}>Oyunlara dön</button>
      </div>
      <div className="card" key={`${round}-${i}`}>
        <div className="row">
          <button className="primary" onClick={() => speak()}>Dinle <kbd>↑</kbd></button>
          <button onClick={() => speak(true)}>Yavaş <kbd>⇧↑</kbd></button>
          {voices.length > 1 ? (
            <select className="voice-select" aria-label="Ses" value={voice.voiceURI} onChange={(e) => choose(e.target.value)}>
              {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
            </select>
          ) : null}
        </div>
        {!/premium|enhanced|gelişmiş|yüksek kalite|natural/i.test(`${voice.voiceURI} ${voice.name}`) ? (
          <p className="small muted" style={{ margin: 0 }}>
            Daha doğal ses için: {VOICE_UPGRADE} Sonra uygulamayı yeniden aç.
          </p>
        ) : null}
        <form className="dictation" onSubmit={(e) => { e.preventDefault(); if (res) next(); else check(); }}>
          {!res ? (
            <input
              ref={inputRef}
              autoFocus
              lang="de"
              aria-label="Duyduğunu yaz"
              placeholder="Duyduğunu yaz, Enter"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => { if (e.key === "ArrowUp") { e.preventDefault(); speak(e.shiftKey); } }}
            />
          ) : (
            <div className="reveal" aria-live="polite">
              {res.ok ? <p className="verdict ok" lang="de">{item.text} · doğru</p> : <DiffLine parts={res.parts} />}
              <p className="small muted" style={{ margin: 0 }}>{item.word.tr.slice(0, 2).join(", ")}</p>
            </div>
          )}
          <button type="submit" className="sr-only">{res ? "Sonraki" : "Kontrol et"}</button>
        </form>
      </div>
      <div className="actions">
        {!res ? (
          <button className="primary wide" onClick={check}>Kontrol et <kbd>Enter</kbd></button>
        ) : (
          <button className="primary wide" onClick={next} autoFocus>{i + 1 >= items.length ? "Sonucu gör" : "Sonraki"} <kbd>Enter</kbd></button>
        )}
      </div>
      <Side>
        <SideStats items={[[`${i + 1}/${items.length}`, "sıra"], [score, "doğru"], ...(best != null ? [[best, "en iyin"] as [number, string]] : [])]} />
        <SideWords title="Bu turda geçenler" words={items.slice(0, res ? i + 1 : i).map((x) => x.word)} />
      </Side>
    </>
  );
}
