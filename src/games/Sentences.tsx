// Örnek cümle oyunları: boşluk doldurma ve cümle dizme.
import { useEffect, useMemo, useState } from "react";
import { WORDS, type Word } from "../data/vocab";
import { gapOf, gapOptions, orderOf, type Gap, type Order } from "../lib/sentences";
import { shuffle } from "../lib/shuffle";
import { markWeak, type SrsState } from "../lib/srs";
import type { Settings } from "../lib/storage";
import { addXp, XP } from "../lib/xp";
import { Stamp } from "../components/Pen";
import { Side, SideStats, SideWords } from "../components/Side";
import { loadGameStats, pickGameWords, recordRound, type GameId } from "./pick";

const ROUND = 10;

interface Props { settings: Settings; srs: SrsState; setSrs: (s: SrsState) => void; onBack: () => void }

/** Tur akışı: sıra, skor, yanlışı tekrara alma, rekor. */
function useRound<T>(id: GameId, props: Props, make: () => T[]) {
  const [round, setRound] = useState(0);
  const items = useMemo(make, [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState<{ record: boolean } | null>(null);
  return {
    key: `${round}-${i}`,
    items, i, score, over,
    item: items[i],
    answer(wordId: string, ok: boolean) {
      if (ok) return setScore((s) => s + 1);
      const next = markWeak(props.srs, wordId);
      if (next !== props.srs) props.setSrs(next);
    },
    next() {
      if (i + 1 >= items.length) {
        addXp(XP.gameRound + score * XP.point);
        setOver({ record: recordRound(id, score, false) });
      } else setI(i + 1);
    },
    restart() { setRound((r) => r + 1); setI(0); setScore(0); setOver(null); },
  };
}

type Round = ReturnType<typeof useRound<{ word: Word }>>;

function Frame({ title, hint, r, onBack, children }: { title: string; hint: string; r: Round; onBack: () => void; children: React.ReactNode }) {
  if (!r.items.length) return <p className="muted">Bu seviyelerde oyun için yeterli örnek cümle yok. Bugün sayfasından başka bir seviye seç.</p>;
  const best = loadGameStats().best[title === "Boşluk doldurma" ? "gap" : "order"];
  if (r.over) {
    return (
      <>
        <header className="page-head"><h2>{r.over.record ? "Yeni rekor!" : `${title} bitti`}</h2></header>
        <div className="finish" style={{ marginTop: 20 }}>
          {r.score ? <Stamp note={`${r.score}/${r.items.length}`} land /> : null}
          <div>
            <p className="muted">{r.items.length} cümleden {r.score} doğru.{best != null && !r.over.record ? ` En iyin: ${best}.` : ""}</p>
            <div className="row start">
              <button className="primary" onClick={r.restart}>Tekrar oyna</button>
              <button onClick={onBack}>Oyunlara dön</button>
            </div>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="progress" role="progressbar" aria-label="Tur ilerlemesi" aria-valuemin={0} aria-valuemax={r.items.length} aria-valuenow={r.i}>
        <span style={{ width: `${(100 * r.i) / r.items.length}%` }} />
      </div>
      <div className="topline">
        <b>{title}</b><span>{hint}</span><span className="spacer" />
        <button className="link" onClick={onBack}>Oyunlara dön</button>
      </div>
      {children}
      <Side>
        <SideStats items={[[`${r.i + 1}/${r.items.length}`, "sıra"], [r.score, "doğru"], ...(best != null ? [[best, "en iyin"] as [number, string]] : [])]} />
        <SideWords title="Bu turda geçenler" words={r.items.slice(0, r.i).map((x) => x.word)} />
      </Side>
    </>
  );
}

interface GapItem { word: Word; gap: Gap; options: string[] }

function makeGaps(props: Props): GapItem[] {
  return pickGameWords(props.srs, props.settings.levels, ROUND * 2, (w) => !!gapOf(w))
    .flatMap((word) => {
      const gap = gapOf(word)!;
      const options = gapOptions(word, gap, WORDS);
      return options ? [{ word, gap, options }] : [];
    })
    .slice(0, ROUND);
}

export function GapFill(props: Props) {
  const r = useRound("gap", props, () => makeGaps(props));
  const [picked, setPicked] = useState<string | null>(null);
  const item = r.item;

  function pick(o: string) {
    if (!item || picked || r.over) return;
    setPicked(o);
    r.answer(item.word.id, o === item.gap.answer);
  }
  useEffect(() => setPicked(null), [r.key]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const o = item?.options[Number(e.key) - 1];
      if (o && !e.ctrlKey && !e.metaKey) pick(o);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <Frame title="Boşluk doldurma" hint="Cümleye uyan kelimeyi seç (1–4)" r={r as Round} onBack={props.onBack}>
      {item ? (
        <>
          <div className="card" key={r.key}>
            <div className="meaning" lang="de">{item.gap.before}<b className="gap">{picked ? item.gap.answer : ""}</b>{item.gap.after}</div>
            {picked ? (
              <p className="small" role="status">
                {picked === item.gap.answer ? "Doğru. " : "Yanlış. "}{item.word.tr.slice(0, 2).join(", ")}
                {item.gap.tr ? <span className="muted"> · {item.gap.tr}</span> : null}
              </p>
            ) : null}
          </div>
          <div className="options actions">
            {item.options.map((o) => (
              <button key={o} lang="de" className={picked ? (o === item.gap.answer ? "right" : o === picked ? "wrong" : "") : ""} onClick={() => pick(o)}>{o}</button>
            ))}
          </div>
          {picked ? <button className="primary wide" autoFocus onClick={r.next}>{r.i + 1 >= r.items.length ? "Sonucu gör" : "Sonraki"}</button> : null}
        </>
      ) : null}
    </Frame>
  );
}

interface OrderItem { word: Word; order: Order; mixed: number[] }

function makeOrders(props: Props): OrderItem[] {
  return pickGameWords(props.srs, props.settings.levels, ROUND, (w) => !!orderOf(w)).map((word) => {
    const order = orderOf(word)!;
    const ids = order.tokens.map((_, i) => i);
    let mixed = shuffle(ids);
    // Karışım doğru sırayla aynı çıktıysa ters çevir.
    if (mixed.every((v, i) => v === i)) mixed = [...ids].reverse();
    return { word, order, mixed };
  });
}

export function Ordering(props: Props) {
  const r = useRound("order", props, () => makeOrders(props));
  const [chosen, setChosen] = useState<number[]>([]);
  const [result, setResult] = useState<boolean | null>(null);
  const item = r.item;
  useEffect(() => { setChosen([]); setResult(null); }, [r.key]);

  function add(t: number) {
    if (!item || result !== null) return;
    const next = [...chosen, t];
    setChosen(next);
    if (next.length === item.order.tokens.length) {
      // Aynı kelime iki kez geçebilir: sıra numarasını değil metni karşılaştır.
      const ok = next.every((v, i) => item.order.tokens[v] === item.order.tokens[i]);
      setResult(ok);
      r.answer(item.word.id, ok);
    }
  }

  return (
    <Frame title="Cümle dizme" hint="Kelimelere sırayla tıklayıp cümleyi kur" r={r as Round} onBack={props.onBack}>
      {item ? (
        <>
          <div className="card" key={r.key}>
            {item.order.tr ? <p className="meaning prompt">{item.order.tr}</p> : null}
            <div className="row start" style={{ flexWrap: "wrap", minHeight: 44 }} aria-label="Kurduğun cümle">
              {chosen.map((t) => (
                <button key={t} lang="de" disabled={result !== null} onClick={() => setChosen(chosen.filter((c) => c !== t))}>{item.order.tokens[t]}</button>
              ))}
              <span>{item.order.end}</span>
            </div>
            {result !== null ? (
              <p className="small" role="status">
                {result ? "Doğru." : <>Örnekteki sıra: <b lang="de">{item.order.tokens.join(" ")}{item.order.end}</b></>}
              </p>
            ) : null}
          </div>
          <div className="row start" style={{ flexWrap: "wrap", marginTop: 12 }}>
            {item.mixed.filter((t) => !chosen.includes(t)).map((t) => (
              <button key={t} lang="de" onClick={() => add(t)}>{item.order.tokens[t]}</button>
            ))}
          </div>
          {result !== null ? <button className="primary wide" autoFocus onClick={r.next}>{r.i + 1 >= r.items.length ? "Sonucu gör" : "Sonraki"}</button> : null}
        </>
      ) : null}
    </Frame>
  );
}
