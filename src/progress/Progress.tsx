import { useState } from "react";
import { LEVELS } from "../data/vocab";
import { series, type DayPoint } from "../lib/dashboard";
import { levelProgress, streak, type SrsState } from "../lib/srs";
import { Side } from "../components/Side";
import { browserKV, load } from "../lib/storage";
import { topErrors, type Submission } from "../lib/store";

const DAYS = 30;

/** Tek serili günlük sütun grafiği; üzerine gelince ya da odaklanınca o günün değeri yazar. */
function Bars({ title, unit, data }: { title: string; unit: string; data: DayPoint[] }) {
  const [hover, setHover] = useState<DayPoint | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((a, d) => a + d.value, 0);
  return (
    <section className="chart-box">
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
      <Bars title="Günlük XP" unit="XP" data={xp} />
      <Bars title="Günlük tekrar" unit="cevap" data={reviews} />
      <ul className="facts">{tiles.map(([v, l]) => <li key={l}><b>{v}</b><span className="muted">{l}</span></li>)}</ul>
      <Side>
        <section>
          <h3>Seviyeler</h3>
          <p className="small muted">Temize çekilen / toplam kelime</p>
          <div className="levels">
            {LEVELS.map((lv) => {
              const p = levels[lv] ?? { total: 0, learned: 0 };
              return (
                <div key={lv} className="level plain">
                  <span className="lv">{lv}</span>
                  <span className="bar"><span style={{ width: p.learned ? `max(4px, ${(100 * p.learned) / p.total}%)` : 0 }} /></span>
                  <span className="count">{p.learned}/{p.total}</span>
                </div>
              );
            })}
          </div>
        </section>
        <section>
          <h3>En sık hatalar</h3>
          <p className="small muted">Son 50 cümle</p>
          {errors.length ? errors.map(([t, n]) => (
            <div key={t} className="err-row">
              <span>{t.replace(/_/g, " ")}</span>
              <span className="bar"><span style={{ width: `${(100 * n) / errMax}%` }} /></span>
              <span className="count">{n}</span>
            </div>
          )) : <p className="small muted">Claude'un kontrol ettiği cümlelerde hata çıktıkça burada birikir.</p>}
        </section>
      </Side>
    </>
  );
}
