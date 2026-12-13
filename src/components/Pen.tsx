import { penSegments, type Fix } from "../lib/pen";

/**
 * Öğretmenin kırmızı kalemi: hatalı kısmın üstünü çizer, doğrusunu el yazısıyla yanına yazar.
 * Cümlede yeri bulunamayan bir düzeltme varsa altına düzeltilmiş cümlenin tamamı yazılır.
 * write: düzeltme yeni geldiyse kalem hareketiyle çizilir.
 */
export function PenLine({ sentence, fixes, corrected, write = false }: {
  sentence: string;
  fixes: Fix[];
  corrected?: string;
  write?: boolean;
}) {
  const { segments, missing } = penSegments(sentence, fixes);
  return (
    <>
      <p className={`pen-line${write ? " write" : ""}`} lang="de">
        {segments.map((seg, i) => seg.kind === "text" ? seg.text : (
          <span key={i}><s>{seg.wrong}</s><span className="pen">{seg.fix}</span></span>
        ))}
      </p>
      {missing.length && corrected ? (
        <p className={`pen-line${write ? " write" : ""}`} lang="de" style={{ marginTop: 0 }}>
          <span className="pen" style={{ marginLeft: 0 }}>{corrected}</span>
        </p>
      ) : null}
    </>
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
