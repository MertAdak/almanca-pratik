import { penLine, type Fix } from "../lib/pen";

/**
 * Öğretmenin kırmızı kalemi: hatalı kısmın üstünü çizer, doğrusunu el yazısıyla yanına yazar.
 * Çizilen cümle her zaman `corrected` ile aynı sonucu verir; yeri değişen kelime çizilip yeni yerine yazılır.
 * write: düzeltme yeni geldiyse kalem hareketiyle çizilir.
 */
export function PenLine({ sentence, fixes, corrected, write = false }: {
  sentence: string;
  fixes: Fix[];
  corrected?: string;
  write?: boolean;
}) {
  const { segments, missing } = penLine(sentence, fixes, corrected);
  return (
    <>
      <p className={`pen-line${write ? " write" : ""}`} lang="de">
        {segments.map((seg, i) => seg.kind === "text" ? seg.text : (
          <span key={i}>{seg.wrong ? <s>{seg.wrong}</s> : null}{seg.fix ? <span className="pen">{seg.fix}</span> : null}</span>
        ))}
      </p>
      {missing.length ? <p className="small muted" style={{ marginTop: 0 }}>Cümlede yeri bulunamayan düzeltme: {missing.map((f) => `${f.wrong} → ${f.fix}`).join(", ")}</p> : null}
    </>
  );
}

export function Stamp({ note, land = false }: { note?: string; land?: boolean }) {
  return (
    <div className={`stamp${land ? " land" : ""}`} role="img" aria-label={`Aferin${note ? `, ${note}` : ""}`}>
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
