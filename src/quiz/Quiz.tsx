// Test sekmesi: çalışılan kelimelerin tekrarı burada. Sonuçlar mastery.ts ile işlenir (3 hatasız gün: temize çekildi).
import { useEffect, useMemo, useState } from "react";
import { WordHead, WordMore } from "../components/WordDetails";
import { Side } from "../components/Side";
import { WORDS, WORDS_BY_ID, type Word } from "../data/vocab";
import { judgeAnswer, type Verdict } from "../lib/answer";
import { buildQuiz, choices, nextQueue, optionLabel, type Question, recordQuiz } from "../lib/quiz";
import { Speak } from "../components/Speak";
import { dayLabel } from "../lib/history";
import { dueWords, hardWords, lastOk, masteryLabel, recordTest, studyDays, testSummary } from "../lib/mastery";
import { TEST_SIZE } from "../lib/plan";
import { dayKey, isMastered, MASTERED, testOf, type SrsState } from "../lib/srs";
import { addXp, XP } from "../lib/xp";

/** Bu kadar gün açık görünür, eskileri katlanır. */
const RECENT_DAYS = 7;

interface Props { srs: SrsState; setSrs: (s: SrsState) => void; onCards: () => void; start?: "due" | "today" }

/** Kelimeler ve temize çekme durumları. */
function WordList({ srs, words }: { srs: SrsState; words: Word[] }) {
  return (
    <ul className="mastery">
      {words.map((w) => {
        const rec = testOf(srs, w.id);
        const ok = rec && lastOk(rec);
        return (
          <li key={w.id}>
            <span className={`mark ${ok === undefined ? "" : ok ? "ok" : "bad"}`} role="img"
              aria-label={ok === undefined ? "Test edilmedi" : ok ? "Son testte doğru" : "Son testte hatalı"}>{ok === undefined ? "–" : ok ? "✓" : "✗"}</span>
            <b lang="de">{optionLabel(w, 1)}</b> <span className="muted">{w.tr[0]}</span>
            {rec?.hard ? <span className="badge hard">zor</span> : null}
            <span className={`count ${rec && isMastered(rec) ? "clean" : ""}`}>{masteryLabel(srs, w.id)}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Kelime grubunun son çözüşü: çözülmedi, yarım kaldı, hatalı kaldı ya da hatasız. */
function Solved({ srs, words }: { srs: SrsState; words: Word[] }) {
  const s = testSummary(srs, words);
  if (!s.last) return <span className="solved">Henüz çözülmedi</span>;
  const part = s.solved < s.total ? `${s.solved}/${s.total} kelime çözüldü` : "";
  const state = s.wrong ? `✗ ${s.wrong} kelime hatalı kaldı` : part ? "" : "✓ Hatasız çözüldü";
  return (
    <span className={`solved ${s.wrong ? "bad" : part ? "" : "ok"}`}>
      {[state, part, `son çözüş: ${dayLabel(at(s.last)).replace(/^(Bugün|Dün)$/, (d) => d.toLowerCase())}`].filter(Boolean).join(" · ")}
    </span>
  );
}

function Session({ words, onRetry, onExit, ...props }: Props & { words: Word[]; onRetry: (w: Word[]) => void; onExit: () => void }) {
  const total = words.length * 3;
  const [queue, setQueue] = useState<Question[]>(() => buildQuiz(words));
  const [asked, setAsked] = useState(0);
  const [result, setResult] = useState<Verdict | null>(null);
  const [picked, setPicked] = useState("");
  const [typed, setTyped] = useState("");
  const [missed, setMissed] = useState<Set<string>>(new Set());
  const q = queue[0];
  const word = q ? WORDS_BY_ID.get(q.id)! : undefined;
  const options = useMemo(() => (word && q.stage < 2 ? choices(word, q.stage, WORDS) : []), [asked]); // eslint-disable-line react-hooks/exhaustive-deps

  function finish(v: Verdict) {
    if (!word) return;
    setResult(v);
    if (v.ok) addXp(XP.point);
    // Kelime testte bir kez işlenir: ilk hatada, ya da hiç hata yapmadan son aşamayı geçince.
    if (!missed.has(word.id) && (!v.ok || q.stage === 2)) props.setSrs(recordTest(props.srs, word.id, v.ok));
    if (!v.ok) setMissed((m) => new Set(m).add(word.id));
  }

  function pick(o: Word) {
    if (result || !word) return;
    setPicked(o.id);
    finish({ ok: o.id === word.id, msg: o.id === word.id ? "Doğru" : "Yanlış" });
  }

  function next() {
    if (!result) return;
    const rest = nextQueue(queue, result.ok);
    if (!rest.length) recordQuiz(dayKey(new Date()));
    setQueue(rest);
    setAsked((n) => n + 1);
    setResult(null);
    setPicked("");
    setTyped("");
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const o = options[Number(e.key) - 1];
      if (o && !e.ctrlKey && !e.metaKey) pick(o);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!q || !word) {
    const wrong = words.filter((w) => missed.has(w.id));
    const right = words.filter((w) => !missed.has(w.id));
    return (
      <>
        <header className="page-head"><h2>Test bitti</h2></header>
        <p>{words.length} kelime, {asked} soru. {wrong.length ? `${wrong.length} kelimede takıldın.` : "Hepsini ilk seferde bildin."}</p>
        {wrong.length ? <><h3>Takıldıkların</h3><WordList srs={props.srs} words={wrong} /></> : null}
        {right.length ? <><h3>Hatasız bildiklerin</h3><WordList srs={props.srs} words={right} /></> : null}
        <p className="small muted">Aynı gün tekrar çözmek sayacı artırmaz; {MASTERED} ayrı gün hatasız bilmen gerekir.</p>
        <div className="row start">
          {wrong.length ? <button className="primary" onClick={() => onRetry(wrong)}>Takıldıklarımı tekrar çöz</button> : null}
          <button className={wrong.length ? "" : "primary"} onClick={() => onRetry(words)}>Aynı testi tekrar çöz</button>
          <button onClick={onExit}>Test seçimine dön</button>
        </div>
      </>
    );
  }

  const done = total - queue.length;
  return (
    <>
      <div className="progress" role="progressbar" aria-label="Test ilerlemesi" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <span style={{ width: `${(100 * done) / total}%` }} />
      </div>
      <div className="topline">
        <b>Test</b>
        <span>{q.stage === 0 ? "Anlamını seç" : q.stage === 1 ? "Almancasını seç" : "Almancasını yaz (isimse artikeliyle)"}</span>
        <span className="spacer" />
        <span className="tabnum">{done}/{total}</span>
      </div>
      <div className="card" key={asked}>
        <div className="meaning big" lang={q.stage === 0 ? "de" : "tr"}>{q.stage === 0 ? optionLabel(word, 1) : optionLabel(word, 0)}</div>
        {q.stage === 2 && !result ? (
          <form className="dictation" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) finish(judgeAnswer(typed, word)); }}>
            <input autoFocus lang="de" aria-label="Almancası" placeholder="Almancasını yaz, Enter" value={typed} onChange={(e) => setTyped(e.target.value)} />
          </form>
        ) : null}
        {result ? (
          <>
            <p className={`verdict ${result.ok ? "ok" : "bad"}`} role="status">
              {result.msg}{result.ok ? "" : <> · Doğrusu: <b>{q.stage === 0 ? optionLabel(word, 0) : optionLabel(word, 1)}</b></>}
            </p>
            <div><Speak text={optionLabel(word, 1)} /></div>
            <WordHead word={word} />
          </>
        ) : null}
      </div>
      {q.stage < 2 ? (
        <div className="options actions">
          {options.map((o) => (
            <button key={o.id} lang={q.stage === 0 ? "tr" : "de"} className={result ? (o.id === word.id ? "right" : o.id === picked ? "wrong" : "") : ""} onClick={() => pick(o)}>
              {optionLabel(o, q.stage)}
            </button>
          ))}
        </div>
      ) : !result ? (
        <div className="actions"><button className="primary wide" onClick={() => finish(typed.trim() ? judgeAnswer(typed, word) : { ok: false, msg: "Bilemedin" })}>{typed.trim() ? "Kontrol et" : "Bilmiyorum"}</button></div>
      ) : null}
      {result ? <button className="primary wide" autoFocus onClick={next}>Sonraki</button> : null}
      <p className="hint small muted"><button className="link" onClick={onExit}>Testi bırak</button></p>
      <Side>
        {result ? <section><h3>Cümle içinde</h3><WordMore word={word} /></section> : (
          <section>
            <h3>Her kelime üç kez sorulur</h3>
            <ol className="stages">
              {["Anlamını seç", "Almancasını seç", "Almancasını yaz"].map((s, k) => <li key={s} aria-current={q.stage === k ? "step" : undefined}>{s}</li>)}
            </ol>
          </section>
        )}
        {missed.size ? <section><h3>Takıldıkların</h3><WordList srs={props.srs} words={words.filter((w) => missed.has(w.id))} /></section> : null}
      </Side>
    </>
  );
}

/** "2026-12-23" → yerel gün ortası (dayLabel için). */
const at = (day: string) => { const [y, m, d] = day.split("-").map(Number); return new Date(y, m - 1, d, 12).getTime(); };

export function Quiz(props: Props) {
  const { srs } = props;
  const days = useMemo(() => studyDays(srs), [srs]);
  const due = useMemo(() => dueWords(srs), [srs]);
  const hard = useMemo(() => hardWords(srs), [srs]);
  const [run, setRun] = useState<{ n: number; words: Word[] } | null>(() => {
    const words = props.start === "due" ? due.slice(0, TEST_SIZE)
      : props.start === "today" ? days.find((d) => d.day === dayKey(new Date()))?.open ?? [] : [];
    return words.length ? { n: 1, words } : null;
  });
  const start = (words: Word[]) => setRun((r) => ({ n: (r?.n ?? 0) + 1, words }));
  if (run) return <Session key={run.n} {...props} words={run.words} onRetry={start} onExit={() => setRun(null)} />;

  const dayRow = (d: (typeof days)[number]) => {
    const clean = d.words.length - d.open.length;
    return (
      <li key={d.day} className="test-row">
        <details>
          <summary>
            <b>{dayLabel(at(d.day))}</b>
            <span className="muted"> · {d.words.length} kelime{d.hard ? `, ${d.hard} tanesinde zorlandın` : ""}{clean ? `, ${clean} temize çekildi` : ""}</span>
            <Solved srs={srs} words={d.words} />
          </summary>
          <WordList srs={srs} words={d.words} />
        </details>
        {d.open.length ? <button aria-label={`${dayLabel(at(d.day))} çalıştıklarını ${testSummary(srs, d.open).solved === d.open.length ? "tekrar çöz" : "test et"}`} onClick={() => start(d.open)}>{testSummary(srs, d.open).solved === d.open.length ? "Tekrar çöz" : "Test et"}</button> : <span className="small muted">hepsi temiz</span>}
      </li>
    );
  };

  return (
    <>
      <header className="page-head"><h2>Test</h2></header>
      <p className="meta">Bir kelimeyi {MASTERED} ayrı günde hatasız bilirsen temize çekilir.</p>
      {days.length ? (
        <>
          <ul className="tests">
            <li className="test-row">
              <span><b>Tekrar zamanı gelenler</b> <span className="muted">· {due.length ? `${due.length} kelime${due.length > TEST_SIZE ? `, ${TEST_SIZE}'şer ${TEST_SIZE}'şer` : ""}` : "şu an yok"}</span></span>
              {due.length ? <button className="primary" onClick={() => start(due.slice(0, TEST_SIZE))}>Test et</button> : null}
            </li>
            <li className="test-row">
              <span><b>Zorlandıklarım</b> <span className="muted">· {hard.length ? `${hard.length} kelime${hard.length > TEST_SIZE ? `, ${TEST_SIZE}'şer ${TEST_SIZE}'şer` : ""}` : "şu an yok"}</span>{hard.length ? <Solved srs={srs} words={hard} /> : null}</span>
              {hard.length ? <button aria-label="Zorlandıklarımı test et" onClick={() => start(hard.slice(0, TEST_SIZE))}>Test et</button> : null}
            </li>
          </ul>
          <h3>Gün gün</h3>
          <ul className="tests">{days.slice(0, RECENT_DAYS).map(dayRow)}</ul>
          {days.length > RECENT_DAYS ? (
            <details className="older"><summary>Daha eski günler ({days.length - RECENT_DAYS})</summary><ul className="tests">{days.slice(RECENT_DAYS).map(dayRow)}</ul></details>
          ) : null}
          <Side>
            {hard.length ? (
              <section><h3>Zorlandıkların</h3><WordList srs={srs} words={hard.slice(0, 10)} /></section>
            ) : null}
            <section>
              <h3>Temize çekmek</h3>
              <p>Aynı kelimeyi {MASTERED} ayrı günde hatasız bil. Bir hata sayacı sıfırlar, kelime ertesi gün yeniden sorulur.</p>
            </section>
          </Side>
        </>
      ) : (
        <>
          <p>Henüz çalışılmış kelimen yok. Önce Kartlar'da birkaç kelime çalış.</p>
          <button className="primary" onClick={props.onCards}>Kartlara git</button>
        </>
      )}
    </>
  );
}
