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
  const nNew = queue.filter((q) => q.isNew).length;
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
        <div><b>{nNew}</b><span>yeni kart</span></div>
        <div><b>{today}</b><span>bugünkü cevap</span></div>
        <div><b>{streak(srs)}</b><span>gün seri</span></div>
      </div>

      <div className="row">
        {queue.length ? (
          <button className="primary" onClick={() => props.go("review")}>
            Kartlara başla ({queue.length})
          </button>
        ) : (
          <span className="muted">Bugünlük kart kalmadı.</span>
        )}
        <button onClick={() => props.go("write")}>Cümle yaz</button>
      </div>

      <h3>Çalışacağın seviyeler</h3>
      <div className="levels">
        {LEVELS.map((lv) => {
          const p = progress[lv] ?? { total: 0, learned: 0 };
          const pct = p.total ? (100 * p.learned) / p.total : 0;
          const on = settings.levels.includes(lv);
          const onlyOne = on && settings.levels.length === 1;
          return (
            <label key={lv} className={`level ${on ? "on" : ""}`} title={onlyOne ? "En az bir seviye seçili olmalı" : undefined}>
              <input type="checkbox" aria-label={lv} checked={on} disabled={onlyOne} onChange={() => toggleLevel(lv)} />
              <span className="lv">{lv}</span>
              {/* Az ilerleme de görünsün diye en az 4px. */}
              <span className="bar"><span style={{ width: p.learned ? `max(4px, ${pct}%)` : 0 }} /></span>
              <span className="small muted">{p.learned}/{p.total}</span>
            </label>
          );
        })}
      </div>

      {errs.length ? (
        <>
          <h3>Son cümlelerdeki en sık hataların</h3>
          <ul className="small">
            {errs.slice(0, 3).map(([t, n]) => <li key={t}>{t.replace(/_/g, " ")}: {n}</li>)}
          </ul>
        </>
      ) : null}
    </div>
  );
}
