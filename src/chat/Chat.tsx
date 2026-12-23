// Konuşma sekmesi: senaryo seç, Almanca yazış, her mesaj için düzeltme al.
import { useEffect, useRef, useState } from "react";
import { Fixes } from "../components/Fixes";
import { PenLine } from "../components/Pen";
import { Side, useWide } from "../components/Side";
import { askChat, buildChatMessage, SCENARIOS, summarize, toSentenceCheck, weekScenario, weekWords, type ChatTurn, type Message, type Scenario } from "../lib/chat";
import { canCheck } from "../lib/check";
import { ClaudeError } from "../lib/claude";
import type { Settings } from "../lib/storage";
import type { Submission } from "../lib/store";
import type { SrsState } from "../lib/srs";
import { addXp, XP } from "../lib/xp";
import { LEVELS } from "../data/vocab";

/** Mesajın notu: geniş pencerede sağ sayfada (yalnızca seçili mesajınki), darda mesajın altında. */
function TurnNote({ turn }: { turn: ChatTurn }) {
  const r = toSentenceCheck(turn);
  if (r.correct && !r.errors.length) return <p className="turn-ok">✓ Doğru</p>;
  return (
    <>
      {r.errors.map((e, i) => <p key={i} className="pen-note write-note"><span className="tag">{e.type.replace(/_/g, " ")}</span>{e.explanation_tr}</p>)}
      {r.natural_alternative && r.natural_alternative !== r.corrected ? <p className="small">Daha doğal: <i lang="de">{r.natural_alternative}</i></p> : null}
    </>
  );
}

/** Mesajın yanındaki kısa durum. */
function turnLabel(turn: ChatTurn): string {
  const r = toSentenceCheck(turn);
  if (r.errors.length) return `${r.errors.length} düzeltme`;
  return r.correct ? "✓ Doğru" : "Not";
}

interface Entry extends Message { turn?: ChatTurn }

interface Props { settings: Settings; apiKey: string; addSubmission: (s: Submission) => void }

function Session({ scenario, onBack, ...props }: Props & { scenario: Scenario; onBack: () => void }) {
  const live = canCheck(props.settings, props.apiKey);
  // Seçili seviyelerin en yükseği.
  const level = [...LEVELS].reverse().find((l) => props.settings.levels.includes(l)) ?? "B1";
  const [log, setLog] = useState<Entry[]>([{ from: "claude", text: scenario.opening }]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const wide = useWide();
  // Notu açık mesaj; seçilmediyse en son düzeltilen.
  const [picked, setPicked] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (log.length > 1) endRef.current?.scrollIntoView({ block: "nearest" }); }, [log, busy]);

  const mine = log.filter((m) => m.from === "me").length;

  async function send() {
    const message = text.trim();
    if (!message || busy) return;
    if (!live) {
      const q = scenario.questions[mine];
      setLog([...log, { from: "me", text: message }, ...(q ? [{ from: "claude" as const, text: q }] : [])]);
      props.addSubmission({ at: Date.now(), wordId: "chat", sentence: message });
      addXp(XP.sentence);
      setText("");
      if (!q) setDone(true);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const turn = await askChat(props.settings, props.apiKey, buildChatMessage(scenario, level, log, message));
      setLog([...log, { from: "me", text: message, turn }, { from: "claude", text: turn.reply }]);
      setPicked(null);
      props.addSubmission({ at: Date.now(), wordId: "chat", sentence: message, result: toSentenceCheck(turn) });
      addXp(turn.check.correct ? XP.sentenceCorrect : XP.sentence);
      setText("");
    } catch (e) {
      setError(e instanceof ClaudeError ? e.message : `Beklenmeyen hata: ${e}`);
    } finally {
      setBusy(false);
    }
  }

  // Claude cevabının Türkçesi: önceki öğrenci mesajının turunda saklı.
  const translation = (i: number) => (i > 0 ? log[i - 1].turn?.reply_tr : undefined);
  const turns = log.flatMap((m) => (m.turn ? [m.turn] : []));
  const shown = picked ?? log.reduce((last, m, i) => (m.turn ? i : last), -1);
  const note = log[shown];

  return (
    <>
      <div className="topline">
        <b>{scenario.title}</b><span>{level}</span><span className="spacer" />
        <button className="link" onClick={done || !mine ? onBack : () => setDone(true)}>{done || !mine ? "Senaryolara dön" : "Sohbeti bitir"}</button>
      </div>
      <Side>
        <section className="chat-notes" aria-live="polite">
          <h3>Öğretmenin notları</h3>
          {note?.turn ? (
            <div key={shown}>
              {note.turn.check.errors.length ? <p className="fixed" lang="de">{note.turn.check.corrected}</p> : null}
              <TurnNote turn={note.turn} />
            </div>
          ) : <p className="muted">{live ? "Mesaj yazınca düzeltmesi burada çıkar." : "Claude kapalıyken düzeltme yapılmaz."}</p>}
        </section>
      </Side>
      {!live ? <p className="small muted">Claude kapalı: sorular sabit, düzeltme yok. Ayarlardan açabilirsin.</p> : null}
      <div className="chat">
        {log.map((m, i) => (
          <div key={i} className={`turn ${m.from}${wide && m.turn && i === shown ? " open" : ""}`}>
            <div className="said">
              <div className="who">
                {m.from === "me" ? "Sen" : "Claude"}
                {wide && m.turn ? (
                  <button className={`turn-state${m.turn.check.errors.length ? " bad" : ""}`} aria-pressed={i === shown} title="Notu sağ sayfada göster" onMouseDown={(e) => e.preventDefault()} onClick={() => setPicked(i)}>{turnLabel(m.turn)}</button>
                ) : null}
              </div>
              {m.turn && toSentenceCheck(m.turn).errors.length ? (
                <PenLine sentence={m.text} fixes={toSentenceCheck(m.turn).errors} corrected={m.turn.check.corrected} write />
              ) : <p lang="de">{m.text}</p>}
              {m.from === "claude" && translation(i) ? <details className="small muted"><summary>Türkçesi</summary>{translation(i)}</details> : null}
            </div>
            {!wide && m.turn ? <div className="note"><TurnNote turn={m.turn} /></div> : null}
          </div>
        ))}
        {busy ? <p className="muted small" role="status">Cevap yazılıyor…</p> : null}
        <div ref={endRef} />
      </div>
      {done ? (
        <div className="summary">
          <b>Seans özeti</b>
          <p className="small" style={{ margin: 0 }}>
            {mine} mesaj yazdın.
            {live ? (summarize(turns).length
              ? ` En sık hatalar: ${summarize(turns).slice(0, 3).map(([t, n]) => `${t.replace(/_/g, " ")} (${n})`).join(", ")}.`
              : " Hata yok.") : ""}
          </p>
          <div className="row start"><button className="primary" onClick={onBack}>Yeni sohbet</button></div>
        </div>
      ) : (
        <form className="composer" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          {error ? <p className="small" role="alert">{error}</p> : null}
          <div className="row">
            <input autoFocus lang="de" aria-label="Mesajın" placeholder="Almanca yaz, Enter" value={text} onChange={(e) => setText(e.target.value)} className="chat-input" />
            <button className="primary" type="submit" disabled={busy || !text.trim()}>Gönder</button>
          </div>
        </form>
      )}
    </>
  );
}

export function Chat(props: Props & { srs: SrsState; subs: Submission[] }) {
  const [scenario, setScenario] = useState<Scenario | null>(null);
  if (scenario) return <Session {...props} scenario={scenario} onBack={() => setScenario(null)} />;
  const words = weekWords(props.srs);
  const scenarios = words.length >= 3 ? [weekScenario(words), ...SCENARIOS] : SCENARIOS;
  return (
    <>
      <header className="page-head"><h2>Konuşma</h2></header>
      <p className="meta">Bir durum seç ve Almanca yazış. Claude açıksa her mesajın düzeltilir.</p>
      <ol className="plan">
        {scenarios.map((s, i) => (
          <li key={s.id} className="step">
            <span className="n" aria-hidden>{i + 1}</span>
            <span className="t"><b>{s.title}</b><span lang="de">{s.opening}</span></span>
            <span className="min" />
            <button className="go" onClick={() => setScenario(s)}>Başla</button>
          </li>
        ))}
      </ol>
      <Side><Fixes subs={props.subs} /></Side>
    </>
  );
}
