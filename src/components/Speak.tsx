import { useEffect, useState } from "react";
import { VOICE_INSTALL } from "../lib/platform";
import { canSpeak, speak } from "../lib/speech";

/** Almanca metni okuyan küçük düğme. Almanca ses kurulu değilse nasıl kurulacağını yazar. */
export function Speak({ text }: { text: string }) {
  const [missing, setMissing] = useState(false);
  // Ses listesi ilk istekte boş gelebilir; tıklamadan önce yüklenmesi için burada istenir.
  useEffect(() => { if (canSpeak()) speechSynthesis.getVoices(); }, []);
  return (
    <>
      <button type="button" className="speak" aria-label={`Dinle: ${text}`} title="Dinle" onClick={() => setMissing(!speak(text))}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 5 6 9H3v6h3l5 4zM15.5 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
        </svg>
      </button>
      {missing ? <span className="small muted" role="status"> Almanca ses bulunamadı. {VOICE_INSTALL}</span> : null}
    </>
  );
}
