import type { ReactNode } from "react";

interface Fix { wrong: string; fix: string }

/**
 * Öğretmenin kırmızı kalemi: cümlede hatalı kısmın üstünü çizer, doğrusunu el yazısıyla yanına yazar.
 * Hatalı kısım cümlede bulunamazsa düzeltme sona eklenir.
 */
export function PenLine({ sentence, fixes }: { sentence: string; fixes: Fix[] }) {
  const parts: ReactNode[] = [];
  let rest = sentence;
  const leftovers: Fix[] = [];
  let key = 0;
  for (const f of fixes) {
    const i = f.wrong ? rest.indexOf(f.wrong) : -1;
    if (i < 0) { leftovers.push(f); continue; }
    parts.push(rest.slice(0, i));
    parts.push(<s key={key++}>{f.wrong}</s>, <span key={key++} className="pen">{f.fix}</span>);
    rest = rest.slice(i + f.wrong.length);
  }
  parts.push(rest);
  return (
    <p className="pen-line" lang="de">
      {parts}
      {leftovers.map((f, i) => <span key={`l${i}`} className="pen"> {f.fix}</span>)}
    </p>
  );
}

export function Stamp({ note, land = false, corner = false }: { note?: string; land?: boolean; corner?: boolean }) {
  return (
    <div className={`stamp${land ? " land" : ""}${corner ? " corner" : ""}`} role="img" aria-label={`Aferin${note ? `, ${note}` : ""}`}>
      {/* Istampa mürekkebinin pürüzü: kenarları hafifçe dağıtır. */}
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
        <filter id="stamp-ink">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.5" />
        </filter>
      </svg>
      <div>Aferin{note ? <small>{note}</small> : null}</div>
    </div>
  );
}
