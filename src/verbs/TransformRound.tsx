import { useMemo, useState } from "react";
import { SUBMIT_KEYS } from "../lib/platform";
import type { Word } from "../data/vocab";
import { ClaudeError, type SentenceCheck } from "../lib/claude";
import { canCheck, checkWith } from "../lib/check";
import type { Settings } from "../lib/storage";
import type { Submission } from "../lib/store";
import { isIrregular, presentSentence, VERBS } from "../lib/verbs";
import { addXp, XP } from "../lib/xp";
import { Lemma } from "../components/WordDetails";
import { CheckResult } from "../components/CheckResult";
import { Side } from "../components/Side";

/** Seçili seviyelerden, önce düzensiz fiiller; Präsens örnek cümlesi olanlar. */
function pickVerb(levels: string[], exclude?: string): { w: Word; sentence: string } | null {
  const pool = VERBS.filter((w) => w.id !== exclude && levels.includes(w.lv))
    .map((w) => ({ w, sentence: presentSentence(w) }))
    .filter((x): x is { w: Word; sentence: string } => !!x.sentence);
  const irr = pool.filter((x) => isIrregular(x.w));
  const src = irr.length && Math.random() < 0.7 ? irr : pool;
  return src[Math.floor(Math.random() * src.length)] ?? null;
}

export function TransformRound(props: {
  settings: Settings;
  apiKey: string;
  addSubmission: (s: Submission) => void;
  onBack: () => void;
}) {
  const { settings } = props;
  const [item, setItem] = useState(() => pickVerb(settings.levels));
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SentenceCheck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selfCheck, setSelfCheck] = useState(false);
  const checkable = canCheck(settings, props.apiKey);
  const context = useMemo(
    () => (item ? `Bu Präsens cümleyi Perfekt'e çevir: "${item.sentence}". Anlamı ve kelimeleri koru, yalnızca zamanı değiştir. Perfekt dışındaki zamanı hata say.` : ""),
    [item],
  );

  function next() {
    setItem(pickVerb(settings.levels, item?.w.id));
    setText(""); setSent(null); setResult(null); setError(null); setSelfCheck(false);
  }

  async function submit() {
    if (!item || !text.trim() || busy || text === sent) return;
    setSent(text);
    if (!checkable) {
      props.addSubmission({ at: Date.now(), wordId: item.w.id, sentence: text });
      addXp(XP.sentence);
      setSelfCheck(true);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await checkWith(settings, props.apiKey, item.w, text, context);
      setResult(r);
      props.addSubmission({ at: Date.now(), wordId: item.w.id, sentence: text, result: r });
      addXp(r.correct && r.errors.length === 0 ? XP.sentenceCorrect : XP.sentence);
    } catch (e) {
      setSent(null);
      setError(e instanceof ClaudeError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (!item) {
    return (
      <>
        <p className="muted">Bu seviyelerde Präsens örnek cümlesi olan fiil bulunamadı.</p>
        <button onClick={props.onBack}>Fiillere dön</button>
      </>
    );
  }
  const { w, sentence } = item;
  return (
    <>
      <div className="topline">
        <b>Cümle dönüştürme</b>
        <span>Präsens → Perfekt</span>
        <span className="spacer" />
        <button className="link small" onClick={props.onBack}>Fiillere dön</button>
      </div>
      <div className="card">
        <Lemma word={w} />
        <div className="meaning">{w.tr.slice(0, 3).join(", ")}</div>
        <p className="source-line" lang="de"><span className="form-label">Präsens</span> {sentence}</p>
        <textarea
          autoFocus
          rows={2}
          aria-label="Perfekt cümlen"
          lang="de"
          placeholder="Aynı cümleyi Perfekt ile yaz."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(); }}
        />
        <div className="row">
          <button className="primary" disabled={busy || !text.trim() || text === sent} onClick={submit}>
            {busy ? "Kontrol ediliyor…" : checkable ? "Kontrol et" : "Kaydet"} <kbd>{SUBMIT_KEYS}</kbd>
          </button>
          <button onClick={next}>{result || selfCheck ? "Sonraki cümle" : "Başka cümle"}</button>
        </div>
        {error ? <div className="bad" role="alert">{error}</div> : null}
        {selfCheck ? (
          <div className="result" role="status">
            <div className="headline">Cümlen kaydedildi.</div>
            <div className="small">
              Kendin kontrol et: Perfekt'te bu fiil <b lang="de">{w.v?.pf}</b> (er/sie/es) şeklinde. Yardımcı fiil ikinci sırada,
              Partizip II cümlenin sonunda mı?
            </div>
          </div>
        ) : null}
        {!checkable && !selfCheck ? (
          <p className="muted small">Claude kontrolü kapalı. Ayarlar'dan Claude Pro üyeliğini ya da API anahtarını seçersen cümlen kontrol edilir.</p>
        ) : null}
      </div>
      <Side>
        <div aria-live="polite">
          {result ? <CheckResult result={result} sentence={sent ?? text} missingLabel="Fiili kullanmadın" /> : (
            <section>
              <h3>Perfekt nasıl kurulur?</h3>
              <p>haben ya da sein ikinci sırada, Partizip II cümlenin en sonunda.</p>
              <p className="muted" lang="de">Ich <b>habe</b> gestern lange <b>gearbeitet</b>.</p>
            </section>
          )}
        </div>
      </Side>
    </>
  );
}
