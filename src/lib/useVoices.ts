import { useEffect, useState } from "react";
import { browserKV, load, save } from "./storage";
import { germanVoices } from "./voices";

/**
 * Sistemdeki Almanca sesler (doğal olan önce) ve seçilen ses; liste geç yüklenebilir.
 * Seçim `voicePick` içinde kalıcıdır, lib/speech.ts de onu okur. Boş seçim: en doğal ses.
 */
export function useGermanVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[] | undefined>(undefined);
  const [chosen, setChosen] = useState<string>(() => load(browserKV, "voicePick", ""));
  useEffect(() => {
    if (!("speechSynthesis" in window)) { setVoices([]); return; }
    const read = () => {
      const all = speechSynthesis.getVoices();
      if (all.length) setVoices(germanVoices(all));
    };
    read();
    speechSynthesis.addEventListener("voiceschanged", read);
    const t = setTimeout(() => setVoices((v) => v ?? []), 1500);
    return () => { speechSynthesis.removeEventListener("voiceschanged", read); clearTimeout(t); };
  }, []);
  const voice = voices === undefined ? undefined : voices.find((v) => v.voiceURI === chosen) ?? voices[0] ?? null;
  const choose = (uri: string) => { save(browserKV, "voicePick", uri); setChosen(uri); };
  return { voice, voices: voices ?? [], chosen, choose };
}
