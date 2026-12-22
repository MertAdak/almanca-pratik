import { useEffect, useMemo, useState } from "react";
import { browserKV, load, save } from "../lib/storage";
import { LEVELS, WORDS } from "../data/vocab";
import grammarData from "../data/grammar.json";
import { dueGrammar } from "../lib/grammar";
import { quizzesOn, studiedWords } from "../lib/quiz";
import { buildQueue, dayKey, levelProgress, streak, type SrsState } from "../lib/srs";
import type { Settings } from "../lib/storage";
import { topErrors, type Submission } from "../lib/store";
import { dayLabel, FIX_DAYS, recentFixes } from "../lib/history";
import { dayPlan, type StepId } from "../lib/plan";
import type { Tab } from "../App";
import type { ReviewMode } from "./Review";
import { PenLine, Stamp } from "./Pen";
import { loadGameStats } from "../games/pick";
import { DAILY_XP_GOAL, xpOn, xpWeek } from "../lib/xp";
import { buildVerbQueue, VERB_NEW_PER_DAY } from "../lib/verbs";
import { loadVerbPrefs } from "../verbs/Verbs";

const STEP_TARGET: Record<StepId, [Tab, ReviewMode | "cards"]> = {
  due: ["review", "due"],
  new: ["review", "new"],
  write: ["write", "all"],
  game: ["games", "all"],
  verbs: ["verbs", "cards"],
  quiz: ["quiz", "all"],
  grammar: ["grammar", "all"],
};

function today() {
  return new Intl.DateTimeFormat("tr-TR", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
}

export function Home(props: {
  settings: Settings;
  setSettings: (s: Settings) => void;
  srs: SrsState;
  subs: Submission[];
  go: (tab: Tab, mode?: ReviewMode | "cards") => void;
}) {
  const { settings, srs, subs } = props;
  const queue = useMemo(() => buildQueue(srs, settings.levels, settings.newPerDay), [srs, settings]);
  const steps = useMemo(() => dayPlan(queue, subs.map((s) => s.at), settings.newPerDay, new Date(), srs.reviewsByDay[dayKey(new Date())] ?? 0,
      loadGameStats().playedDays[dayKey(new Date())] ?? 0,
      buildVerbQueue(srs, { levels: settings.levels, irregularOnly: loadVerbPrefs().irregularOnly, newPerDay: VERB_NEW_PER_DAY }).length,
      srs.verbIntroduced?.[dayKey(new Date())] ?? 0,
      { studied: studiedWords(srs, WORDS).length, quizToday: quizzesOn(dayKey(new Date())), grammarDue: dueGrammar(srs, grammarData.topics).length }),
    [queue, subs, settings.newPerDay, srs]);
  const nowIdx = steps.findIndex((s) => !s.done);
  // Daha önce "bitti" görülmemiş adımlar bu açılışta kalemle çizilir; görülenler hatırlanır.
  const todayKey = dayKey(new Date());
  const [justDone] = useState(() => {
    const seen = load<{ day: string; ids: string[] }>(browserKV, "seenDone", { day: "", ids: [] });
    const prev = seen.day === todayKey ? seen.ids : [];
    return new Set(steps.filter((s) => s.done && !s.skipped && !prev.includes(s.id)).map((s) => s.id));
  });
  useEffect(() => {
    save(browserKV, "seenDone", { day: todayKey, ids: steps.filter((s) => s.done && !s.skipped).map((s) => s.id) });
  }, [steps, todayKey]);
  const allDone = nowIdx < 0;
  const left = steps.reduce((a, s) => a + s.minutes, 0);
  const progress = useMemo(() => levelProgress(srs), [srs]);
  const [lastFix, ...olderFixes] = useMemo(() => recentFixes(subs), [subs]);
  const errs = topErrors(subs);
  const xp = xpOn(new Date());
  const week = xpWeek();

  function start(i: number) {
    const [tab, mode] = STEP_TARGET[steps[i].id];
    props.go(tab, mode);
  }

  // Enter: sıradaki adıma başla (odak bir düğmede ya da alanda değilse).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement;
      if (e.key !== "Enter" || nowIdx < 0 || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(el?.tagName)) return;
      e.preventDefault();
      start(nowIdx);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function toggleLevel(lv: (typeof LEVELS)[number]) {
    const has = settings.levels.includes(lv);
    const levels = has ? settings.levels.filter((l) => l !== lv) : [...settings.levels, lv];
    if (levels.length) props.setSettings({ ...settings, levels });
  }

  return (
    <>
      <header className="page-head">
        <h2>Bugünün planı</h2>
        <span className="date">{today()}</span>
        <span className="streak"><b>{streak(srs)}</b> gün seri</span>
        <span className="xp" title={`Son 7 gün: ${week.join(", ")} XP`}>
          <span><b>{xp}</b>/{DAILY_XP_GOAL} XP</span>
          <span className="xp-bar" aria-hidden><span style={{ width: `${Math.min(100, (100 * xp) / DAILY_XP_GOAL)}%` }} /></span>
        </span>
      </header>
      <p className="meta">
        {allDone ? "Bugünkü ödevlerin bitti." : `Kalan: yaklaşık ${left} dk · sıradaki: ${steps[nowIdx].title.toLowerCase()}`}
      </p>

      <ol className="plan">
        {steps.map((s, i) => {
          const state = s.skipped ? "skip" : s.done ? `done${justDone.has(s.id) ? " just-done" : ""}` : i === nowIdx ? "now" : "";
          return (
            <li key={s.id} className={`step ${state}`}>
              <span className="n" aria-hidden>{i + 1}</span>
              <span className="t">
                <b>{s.title}</b>
                <span>{s.detail}</span>
              </span>
              <span className="min">{s.skipped ? "" : s.done ? "bitti" : `~${s.minutes} dk`}</span>
              {s.done ? (
                s.id === "write" || s.id === "game" || s.id === "quiz" ? <button onClick={() => start(i)}>Biraz daha</button> : <span />
              ) : i === nowIdx ? (
                <button className="go" onClick={() => start(i)}>Başla <kbd>↵</kbd></button>
              ) : (
                <button onClick={() => start(i)}>Başla</button>
              )}
            </li>
          );
        })}
      </ol>

      <div className="boxes">
        <section className="box" aria-labelledby="fix-h">
          <h3 id="fix-h">Son düzeltme</h3>
          {lastFix?.result ? (
            <>
              <PenLine sentence={lastFix.sentence} fixes={lastFix.result.errors} corrected={lastFix.result.corrected} />
              <p className="pen-note" style={{ margin: 0 }}>{lastFix.result.errors[0].explanation_tr}</p>
            </>
          ) : (
            <p className="small muted" style={{ margin: 0 }}>Son {FIX_DAYS} günde Claude'un düzelttiği cümleler burada, kırmızı kalemle görünür.</p>
          )}
          {olderFixes.length ? (
            <details className="fix-history">
              <summary>Son {FIX_DAYS} günün diğer düzeltmeleri ({olderFixes.length})</summary>
              {olderFixes.map((f, i) => {
                const day = dayLabel(f.at);
                return (
                  <div key={f.at}>
                    {i === 0 || dayLabel(olderFixes[i - 1].at) !== day ? <div className="fix-day">{day}</div> : null}
                    <PenLine sentence={f.sentence} fixes={f.result!.errors} corrected={f.result!.corrected} />
                    {f.result!.errors.map((e, j) => <p key={j} className="small muted" style={{ margin: 0 }}>{e.explanation_tr}</p>)}
                  </div>
                );
              })}
            </details>
          ) : null}
          {errs.length ? (
            <p className="small muted" style={{ margin: "8px 0 0" }}>
              En sık: {errs.slice(0, 3).map(([t, n]) => `${t.replace(/_/g, " ")} (${n})`).join(", ")}
            </p>
          ) : null}
        </section>

        <section className="box" aria-labelledby="lv-h">
          <h3 id="lv-h">Çalıştığın seviyeler</h3>
          <div className="levels">
            {LEVELS.map((lv) => {
              const p = progress[lv] ?? { total: 0, learned: 0 };
              const pct = p.total ? (100 * p.learned) / p.total : 0;
              const on = settings.levels.includes(lv);
              const onlyOne = on && settings.levels.length === 1;
              return (
                <label key={lv} className="level" title={onlyOne ? "En az bir seviye seçili olmalı" : undefined}>
                  <input type="checkbox" aria-label={lv} checked={on} disabled={onlyOne} onChange={() => toggleLevel(lv)} />
                  <span className="lv">{lv}</span>
                  {/* Az ilerleme de görünsün diye en az 4px. */}
                  <span className="bar"><span style={{ width: p.learned ? `max(4px, ${pct}%)` : 0 }} /></span>
                  <span className="count">{p.learned}/{p.total}</span>
                </label>
              );
            })}
          </div>
        </section>
      </div>

      {allDone ? <Stamp note="bugün" corner land /> : null}
    </>
  );
}
