// Almanca seslendirme: Ayarlar'da ya da Dinle-yaz'da seçilen sesi kullanır, yoksa en doğal Almanca sesi seçer.
import { browserKV, load } from "./storage";
import { germanVoices } from "./voices";

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Metni okur. Almanca ses yoksa false döner (yanlış aksanla okumaz). */
export function speak(text: string): boolean {
  if (!canSpeak()) return false;
  const voices = germanVoices(speechSynthesis.getVoices());
  const chosen = load(browserKV, "voicePick", "");
  const voice = voices.find((v) => v.voiceURI === chosen) ?? voices[0];
  if (!voice) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 0.9;
  speechSynthesis.speak(u);
  return true;
}
