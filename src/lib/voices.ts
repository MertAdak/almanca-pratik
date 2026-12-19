export interface VoiceLike { name: string; lang: string; voiceURI: string }

/** Eloquence sesleri (Eddy, Flo, Grandma…) çok robotik; Almanca öğrenmek için kullanılmaz. */
const ROBOTIC = /eloquence|\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;

/** Büyük olan daha doğal: indirilen Premium, sonra Gelişmiş, sonra hazır Anna. */
function quality(v: VoiceLike): number {
  const id = `${v.voiceURI} ${v.name}`;
  if (/premium/i.test(id)) return 4;
  if (/enhanced|gelişmiş/i.test(id)) return 3;
  if (/siri/i.test(id)) return 2;
  return /anna/i.test(id) ? 1 : 0;
}

/** Almanca sesler, en doğaldan başlayarak; robotik olanlar dışarıda. */
export function germanVoices<T extends VoiceLike>(voices: T[]): T[] {
  return voices
    .filter((v) => v.lang.replace("_", "-").startsWith("de") && !ROBOTIC.test(`${v.voiceURI} ${v.name}`))
    .sort((a, b) => quality(b) - quality(a) || Number(b.lang.startsWith("de-DE")) - Number(a.lang.startsWith("de-DE")));
}
