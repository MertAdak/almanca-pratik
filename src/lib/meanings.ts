// Kullanıcının düzelttiği Türkçe anlamlar: veri setinin üstüne yazılır, ayrı saklanır.
import { WORDS_BY_ID, type Word } from "../data/vocab";
import { browserKV, load, save, type KV } from "./storage";

type Fixes = Record<string, string[]>;
const originals = new Map<string, Pick<Word, "tr" | "u">>();

function put(w: Word, tr: string[]) {
  if (!originals.has(w.id)) originals.set(w.id, { tr: w.tr, u: w.u });
  w.tr = tr;
  delete w.u;
}

/** Uygulama açılırken bir kez: kayıtlı düzeltmeleri kelimelere işler. */
export function applyMeanings(kv: KV = browserKV) {
  for (const [id, tr] of Object.entries(load<Fixes>(kv, "meanings", {}))) {
    const w = WORDS_BY_ID.get(id);
    if (w && tr.length) put(w, tr);
  }
}

/** Virgülle ayrılmış yeni anlamları kaydeder; boş metin veri setindeki anlama döner. */
export function setMeaning(w: Word, text: string, kv: KV = browserKV) {
  const tr = text.split(",").map((s) => s.trim()).filter(Boolean);
  const fixes = { ...load<Fixes>(kv, "meanings", {}) };
  if (tr.length) {
    fixes[w.id] = tr;
    put(w, tr);
  } else {
    delete fixes[w.id];
    const o = originals.get(w.id);
    if (o) Object.assign(w, o);
  }
  save(kv, "meanings", fixes);
}
