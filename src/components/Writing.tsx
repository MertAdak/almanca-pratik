import { useMemo, useState } from "react";
import { WORDS, type Word } from "../data/vocab";
import { buildUserMessage, checkSentence, ClaudeError, type SentenceCheck } from "../lib/claude";
import { checkWithClaudeCode } from "../lib/claudeCode";
import { cardKey, type SrsState } from "../lib/srs";
import type { Settings } from "../lib/storage";
import type { Submission } from "../lib/store";
import { Lemma, WordDetails } from "./WordDetails";
import { PenLine } from "./Pen";
import { SENTENCE_GOAL } from "../lib/plan";
import { dayKey } from "../lib/srs";

const CONTEXTS = [
  undefined,
  "Cümleyi Perfekt (geçmiş zaman) ile kur.",
  "Bir yan cümle (weil, dass, wenn, obwohl...) kullan.",
  "Soru cümlesi kur.",
  "Bir e-postadan alınmış gibi resmi bir cümle kur.",
  "Modal fiil (können, müssen, wollen...) kullan.",
];

/** Önce çalışılmış kelimelerden, yoksa seçili seviyelerden rastgele kelime seçer. */
export function pickWord(srs: SrsState, levels: string[], exclude?: string): Word {
  const pool = WORDS.filter((w) => levels.includes(w.lv) && w.id !== exclude);
  const studied = pool.filter((w) => srs.cards[cardKey(w.id, "de-tr")]);
  const src = studied.length >= 5 && Math.random() < 0.8 ? studied : pool;
  return src[Math.floor(Math.random() * src.length)] ?? WORDS[0];
}

const pickContext = () => CONTEXTS[Math.floor(Math.random() * CONTEXTS.length)];

export function Writing(props: { settings: Settings; apiKey: string; srs: SrsState; addSubmission: (s: Submission) => void; subs: Submission[] }) {
  const { settings, srs } = props;
  const [word, setWord] = useState<Word>(() => pickWord(srs, settings.levels));
  const [context, setContext] = useState<string | undefined>(pickContext);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SentenceCheck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  // Aynı metin iki kez gönderilmesin.
  const [sent, setSent] = useState<string | null>(null);
  // Claude Pro yolunda anahtar gerekmez; kurulum/giriş sorunları kontrol anında açıklanır.
  const hasKey = settings.checker === "claude-code" || props.apiKey.trim().length > 0;

  // "Önceki cümleler": bu kelime ekrana gelmeden önce yazılanlar; şimdiki denemeler listede görünmez.
  const [shownAt, setShownAt] = useState(() => Date.now());
  const history = useMemo(
    () => props.subs.filter((s) => s.wordId === word.id && s.at < shownAt).slice(-3).reverse(),
    [props.subs, word.id, shownAt],
  );

  function next() {
    setWord(pickWord(srs, settings.levels, word.id));
    setShownAt(Date.now());
    setContext(pickContext());
    setText("");
    setResult(null);
    setError(null);
    setShowHelp(false);
    setSent(null);
  }

  async function submit() {
    if (!text.trim() || busy || text === sent) return;
    if (!hasKey) {
      setSent(text);
      props.addSubmission({ at: Date.now(), wordId: word.id, sentence: text });
      setShowHelp(true);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = settings.checker === "claude-code"
        ? await checkWithClaudeCode(settings.model, buildUserMessage(word, text, word.lv, context))
        : await checkSentence({ apiKey: props.apiKey, model: settings.model, word, sentence: text, level: word.lv, context });
      setResult(r);
      setSent(text);
      props.addSubmission({ at: Date.now(), wordId: word.id, sentence: text, result: r });
    } catch (e) {
      setError(e instanceof ClaudeError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const ok = result && result.correct && result.errors.length === 0;
  const todayKey = dayKey(new Date());
  const writtenToday = props.subs.filter((s) => dayKey(new Date(s.at)) === todayKey).length;
  return (
    <>
      <div className="topline">
        <b>Cümle yaz</b>
        <span>{word.lv}</span>
        <span className="spacer" />
        <span aria-live="polite">Bugün {writtenToday}/{SENTENCE_GOAL} cümle</span>
      </div>
      <div className="card">
        <Lemma word={word} />
        <div className="meaning">{word.tr.slice(0, 3).join(", ")}</div>
        {context ? <div className="task">{context}</div> : null}
        <textarea
          autoFocus
          rows={3}
          aria-label="Cümlen"
          lang="de"
          placeholder="Bu kelimeyle Almanca bir cümle yaz."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
          }}
        />
        <div className="row">
          <button className="primary" disabled={busy || !text.trim() || text === sent} onClick={submit}>
            {busy ? "Kontrol ediliyor…" : hasKey ? "Kontrol et" : "Kaydet"} <kbd>⌘↵</kbd>
          </button>
          {result && !ok ? (
            <button onClick={() => { setResult(null); }}>Düzeltip tekrar dene</button>
          ) : null}
          <button onClick={next}>{result || showHelp ? "Sonraki kelime" : "Başka kelime"}</button>
        </div>
        {error ? <div className="bad" role="alert">{error}</div> : null}
        {!hasKey && !showHelp ? (
          <p className="muted small">
            Claude kontrolü kapalı. Ayarlar'dan Claude Pro üyeliğini ya da bir API anahtarını seçersen cümlelerin kontrol edilir; şimdilik cümlen
            kaydedilir{word.ex?.length ? " ve örnek cümlelerle karşılaştırabilirsin" : ""}.
          </p>
        ) : null}
        {showHelp ? (
          <div className="result" role="status">
            <div className="headline">Cümlen kaydedildi.</div>
            <div className="small">
              {word.ex?.length
                ? "Aşağıdaki örneklerle karşılaştır: artikel, fiil çekimi ve kelime sırası aynı mı?"
                : "Bu kelime için örnek cümle yok. Artikeli, fiil çekimini ve fiilin yerini (V2) kendin kontrol et."}
            </div>
          </div>
        ) : null}
        {result ? (
          <div className={`result ${ok ? "ok-box" : "bad-box"}`}>
            <div className="headline">{ok ? "Doğru!" : result.used_target_word ? "Öğretmenin düzeltmeleri" : "Hedef kelimeyi kullanmadın"}</div>
            {!ok ? <PenLine sentence={sent ?? text} fixes={result.errors} corrected={result.corrected} write /> : null}
            {!ok && result.errors.length === 0 ? <p className="pen-line" lang="de">{result.corrected}</p> : null}
            <div className="err-list write-note">
              {result.errors.map((e, i) => (
                <div key={i} className="err small">
                  <span className="tag">{e.type.replace(/_/g, " ")}</span>{e.explanation_tr}
                </div>
              ))}
            </div>
            {result.natural_alternative && result.natural_alternative !== result.corrected ? (
              <div className="small">Daha doğal: <i>{result.natural_alternative}</i></div>
            ) : null}
            {result.tip_tr ? <div className="small muted">İpucu: {result.tip_tr}</div> : null}
          </div>
        ) : null}
        {showHelp ? <WordDetails word={word} showMeaning={false} /> : null}
        {history.length ? (
          <div className="history small muted">
            Bu kelimeyle önceki cümlelerin:
            <ul>{history.map((h) => <li key={h.at}>{h.sentence}</li>)}</ul>
          </div>
        ) : null}
      </div>
    </>
  );
}

