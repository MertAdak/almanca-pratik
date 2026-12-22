// Kelimeler arası bağları Wiktionary'den (CC BY-SA) kurar: src/data/relations.json.
// s: eş/yakın anlamlı, a: zıt anlamlı, f: aynı aileden. Yalnızca uygulamada olan kelimeler bağlanır.
// Kullanım: node scripts/build_relations.mjs <lemmas.json klasörü>  (önce extract_wiktionary.mjs)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const read = (f) => JSON.parse(readFileSync(f, "utf8"));
const words = [...read("src/data/vocab.json"), ...read("src/data/vocab_extra.json")];
const posOf = (p) => (p === "noun" || p === "verb" ? p : "other");
const byKey = new Map(), byWord = new Map();
for (const w of words) {
  if (!byKey.has(`${w.l}|${w.p}`)) byKey.set(`${w.l}|${w.p}`, w.id);
  byWord.set(w.l, [...(byWord.get(w.l) ?? []), w.id]);
}
const out = {};
const add = (id, k, other) => {
  if (id === other) return;
  const list = ((out[id] ??= {})[k] ??= []);
  if (!list.includes(other)) list.push(other);
};
for (const l of read(join(process.argv[2], "lemmas.json"))) {
  const p = posOf(l.p), id = byKey.get(`${l.w}|${p}`);
  if (!id) continue;
  for (const [k, names] of [["s", l.syn], ["a", l.ant]]) for (const n of names) {
    const o = byKey.get(`${n}|${p}`);
    if (o) add(id, k, o);
  }
  for (const n of l.der) for (const o of byWord.get(n) ?? []) { add(id, "f", o); add(o, "f", id); }
}
const MAX = { s: 3, a: 2, f: 6 };
for (const r of Object.values(out)) for (const k of Object.keys(r)) {
  if (k === "f") r.f = r.f.filter((x) => !r.s?.includes(x));
  r[k] = r[k].slice(0, MAX[k]);
  if (!r[k].length) delete r[k];
}
writeFileSync("src/data/relations.json", "{\n" + Object.entries(out).filter(([, r]) => Object.keys(r).length).map(([id, r]) => `${JSON.stringify(id)}:${JSON.stringify(r)}`).join(",\n") + "\n}\n");
const n = (k) => Object.values(out).filter((r) => r[k]?.length).length;
console.log(`${words.length} kelime: eş ${n("s")}, zıt ${n("a")}, aile ${n("f")}`);
