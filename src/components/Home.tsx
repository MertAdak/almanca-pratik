import { LEVELS } from "../data/vocab";
import { buildQueue, levelProgress, streak, dayKey, type SrsState } from "../lib/srs";
import type { Settings } from "../lib/storage";
import { topErrors, type Submission } from "../lib/store";
import { useMemo } from "react";

export function Home(props: {
  settings: Settings;
  setSettings: (s: Settings) => void;
  srs: SrsState;
  subs: Submission[];
  go: (tab: "review" | "write") => void;
}) {
  const { settings, srs } = props;
  const queue = useMemo(() => buildQueue(srs, settings.levels, settings.newPerDay), [srs, settings]);
  const nNew = queue.filter((q) => q.isNew && q.dir === "de-tr").length;
  const nDue = queue.length - nNew;
  const progress = useMemo(() => levelProgress(srs), [srs]);
  const errs = topErrors(props.subs);
  const today = srs.reviewsByDay[dayKey(new Date())] ?? 0;

  function toggleLevel(lv: (typeof LEVELS)[number]) {
    const has = settings.levels.includes(lv);
    const levels = has ? settings.levels.filter((l) => l !== lv) : [...settings.levels, lv];
    if (levels.length) props.setSettings({ ...settings, levels });
  }

  return (
    <div className="panel">
      <h2>Bugün</h2>
      <div className="stats">
        <div><b>{nDue}</b><span>tekrar</span></div>
        <div><b>{nNew}</b><span>yeni kelime</span></div>
        <div><b>{today}</b><span>bugün çalışılan</span></div>
        <div><b>{streak(srs)}</b><span>gün seri</span></div>
      </div>

      <h3>Çalışacağın seviyeler</h3>
      <div className="levels">
        {LEVELS.map((lv) => {
          const p = progress[lv] ?? { total: 0, learned: 0 };
          const pct = p.total ? Math.round((100 * p.learned) / p.total) : 0;
          return (
            <label key={lv} className={`level ${settings.levels.includes(lv) ? "on" : ""}`}>
              <input type="checkbox" checked={settings.levels.includes(lv)} onChange={() => toggleLevel(lv)} />
              <span className="lv">{lv}</span>
              <span className="bar"><span style={{ width: `${pct}%` }} /></span>
              <span className="small muted">{p.learned}/{p.total}</span>
            </label>
          );
        })}
      </div>

      <div className="row">
        <button className="primary" onClick={() => props.go("review")} disabled={!queue.length}>
          Kartlara başla ({queue.length})
        </button>
        <button onClick={() => props.go("write")}>Cümle yaz</button>
      </div>

      {errs.length ? (
        <>
          <h3>Son cümlelerdeki en sık hataların</h3>
          <ul className="small">
            {errs.slice(0, 3).map(([t, n]) => <li key={t}>{t.replace("_", " ")}: {n}</li>)}
          </ul>
        </>
      ) : null}
    </div>
  );
}
