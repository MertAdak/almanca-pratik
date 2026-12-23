import { useState } from "react";
import { LEVELS } from "../data/vocab";
import { series, type DayPoint } from "../lib/dashboard";
import { levelProgress, streak, type SrsState } from "../lib/srs";
import { browserKV, load } from "../lib/storage";
import { topErrors, type Submission } from "../lib/store";

const DAYS = 30;

/** Tek serili günlük sütun grafiği; üzerine gelince ya da odaklanınca o günün değeri yazar. */
function Bars({ title, unit, data }: { title: string; unit: string; data: DayPoint[] }) {
  const [hover, setHover] = useState<DayPoint | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((a, d) => a + d.value, 0);
  return (
    <section className="box">
      <h3>{title}</h3>
      <p className="chart-read" aria-live="polite">{hover ? `${hover.label}: ${hover.value} ${unit}` : `Toplam ${total} ${unit} · en yüksek gün ${total ? max : 0}`}</p>
      <div className="chart" role="img" aria-label={`${title}: son ${data.length} günde toplam ${total} ${unit}`} onMouseLeave={() => setHover(null)}>
        {data.map((d) => (
          <span key={d.key} className="col" onMouseEnter={() => setHover(d)}>
            {d.value ? <i style={{ height: `max(3px, ${(100 * d.value) / max}%)` }} /> : null}
          </span>
        ))}
      </div>
      <div className="chart-axis small muted"><span>{data[0].label}</span><span>{data[data.length - 1].label}</span></div>
      <details className="fix-history">
        <summary>Tablo</summary>
        <table className="chart-table">
          <tbody>{data.filter((d) => d.value).map((d) => <tr key={d.key}><th>{d.label}</th><td>{d.value} {unit}</td></tr>)}</tbody>
        </table>
      </details>
    </section>
  );
}

export function Progress({ srs, subs }: { srs: SrsState; subs: Submission[] }) {
  const xp = series(load<Record<string, number>>(browserKV, "xp", {}), DAYS);
  const reviews = series(srs.reviewsByDay, DAYS);
  const levels = levelProgress(srs);
  const started = Object.keys(srs.cards).filter((k) => k.endsWith("|de-tr")).length;
  const learned = Object.values(levels).reduce((a, l) => a + l.learned, 0);
  const verbs = Object.keys(srs.cards).filter((k) => k.endsWith("|verb-forms")).length;
  const errors = topErrors(subs).slice(0, 6);
  const errMax = errors[0]?.[1] ?? 1;
  const checked = subs.filter((s) => s.result);
  const correct = checked.filter((s) => !s.result!.errors.length).length;
  const tiles: [string | number, string][] = [
    [streak(srs), "gün seri"],
    [learned, `temize çekilen kelime (${started} başlanan)`],
    [verbs, "çalışılan fiil"],
    [subs.length, "yazılan cümle"],
    [checked.length ? `%${Math.round((100 * correct) / checked.length)}` : "–", "hatasız cümle"],
  ];
  return (
    <>
      <header className="page-head"><h2>İlerleme</h2></header>
      <p className="meta">Son {DAYS} gün.</p>
      <div className="tiles">{tiles.map(([v, l]) => <div key={l} className="box"><b>{v}</b><span className="small muted">{l}</span></div>)}</div>
      <div className="boxes">
        <Bars title="Günlük XP" unit="XP" data={xp} />
        <Bars title="Günlük tekrar" unit="cevap" data={reviews} />
        <section className="box">
          <h3>Seviyeler (temize çekilen / toplam)</h3>
          <div className="levels">
            {LEVELS.map((lv) => {
              const p = levels[lv] ?? { total: 0, learned: 0 };
              return (
                <div key={lv} className="level">
                  <span /><span className="lv">{lv}</span>
                  <span className="bar"><span style={{ width: p.learned ? `max(4px, ${(100 * p.learned) / p.total}%)` : 0 }} /></span>
                  <span className="count">{p.learned}/{p.total}</span>
                </div>
              );
            })}
          </div>
        </section>
        <section className="box">
          <h3>En sık hatalar (son 50 cümle)</h3>
          {errors.length ? errors.map(([t, n]) => (
            <div key={t} className="err-row small">
              <span>{t.replace(/_/g, " ")}</span>
              <span className="bar"><span style={{ width: `${(100 * n) / errMax}%` }} /></span>
              <span className="count">{n}</span>
            </div>
          )) : <p className="small muted">Claude'un kontrol ettiği cümlelerde hata çıktıkça burada birikir.</p>}
        </section>
      </div>
    </>
  );
}
