// Açık defterin sağ sayfası. Solda iş, sağda o işin notları: düzeltme, örnek, skor, kelime listesi.
import { createContext, useContext, useEffect, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { displayLemma, type Word } from "../data/vocab";
import { browserKV, load, save } from "../lib/storage";
import { articleClass } from "./WordDetails";

/** Sağ sayfanın DOM düğümü; App.tsx verir. */
export const SideContext = createContext<HTMLElement | null>(null);

/** İçeriğini sağ sayfaya basar. Hiçbir ekran kullanmazsa sağ sayfa kapanır, sol sayfa tam genişlik olur. */
export function Side({ children }: { children: ReactNode }) {
  const el = useContext(SideContext);
  return el ? createPortal(children, el) : null;
}

const WIDE = "(min-width: 1080px)";
/** İki sayfa yan yana mı? App.css'teki kırılmayla aynı değer. */
export function useWide(): boolean {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

/** Sağ sayfanın yüzde payı; App.css'teki --rw. Alt sınırı dar pencerede ayrıca --rmin korur. */
const RW = { min: 20, max: 50, normal: 38 };

/** İki sayfanın arasındaki tutamak: fareyle ya da ok tuşlarıyla genişlik, çift tıklayınca ilk hâli. */
export function Splitter() {
  const [rw, setRw] = useState(() => load(browserKV, "sideWidth", RW.normal));
  useEffect(() => { document.documentElement.style.setProperty("--rw", String(rw)); }, [rw]);

  const clamp = (v: number) => Math.round(Math.min(RW.max, Math.max(RW.min, v)) * 10) / 10;
  const keep = (v: number) => { setRw(v); save(browserKV, "sideWidth", v); };

  function move(e: PointerEvent<HTMLDivElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const page = e.currentTarget.parentElement!.getBoundingClientRect();
    setRw(clamp((100 * (page.right - e.clientX)) / page.width));
  }
  function key(e: KeyboardEvent) {
    const step = { ArrowLeft: 2, ArrowRight: -2 }[e.key];
    if (!step) return;
    e.preventDefault();
    e.stopPropagation();
    keep(clamp(rw + step));
  }

  return (
    <div className="splitter" role="separator" aria-orientation="vertical" aria-label="Sağ sayfanın genişliği" tabIndex={0}
      aria-valuenow={Math.round(rw)} aria-valuemin={RW.min} aria-valuemax={RW.max} title="Sürükle: genişliği ayarla. Çift tıkla: ilk hâli."
      // Odak yazı alanında kalsın, sürüklerken metin seçilmesin.
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={(e) => { if (e.button === 0) e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={move} onLostPointerCapture={() => save(browserKV, "sideWidth", rw)}
      onDoubleClick={() => keep(RW.normal)} onKeyDown={key} />
  );
}

/** Bu oturumda geçen kelimeler, en yenisi üstte. */
export function SideWords({ title, words, detail }: { title: string; words: Word[]; detail?: (w: Word) => ReactNode }) {
  if (!words.length) return null;
  return (
    <section>
      <h3>{title}</h3>
      <ul className="side-words">
        {[...words].reverse().slice(0, 12).map((w, i) => (
          <li key={`${w.id}-${words.length - i}`}>
            <b lang="de" className={articleClass(w)}>{displayLemma(w)}</b>
            <span className="muted">{detail ? detail(w) : w.tr.slice(0, 2).join(", ")}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Büyük sayılar: skor, süre, seri. */
export function SideStats({ items }: { items: [ReactNode, string][] }) {
  return <div className="side-stats">{items.map(([v, l]) => <div key={l}><b>{v}</b><span className="muted">{l}</span></div>)}</div>;
}
