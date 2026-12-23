// Açık defterin sağ sayfası. Solda iş, sağda o işin notları: düzeltme, örnek, skor, kelime listesi.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { displayLemma, type Word } from "../data/vocab";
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
