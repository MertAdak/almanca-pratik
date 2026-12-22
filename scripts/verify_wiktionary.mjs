// Türkçe anlamları ve haben/sein bilgisini Wiktionary ile doğrular; düzeltmeleri src/data/wiktionary_fixes.json'a yazar.
// Girdi (kaikki.org, CC BY-SA), proje dışında bir klasöre indir:
//   tr.jsonl.gz  https://kaikki.org/trwiktionary/raw-wiktextract-data.jsonl.gz  (~49 MB, Türkçe Wiktionary)
//   de.jsonl.gz  https://kaikki.org/dewiktionary/raw-wiktextract-data.jsonl.gz  (~314 MB, Almanca Wiktionary)
// Kullanım: node scripts/verify_wiktionary.mjs <klasör>
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import zlib from "node:zlib";

const dir = process.argv[2];
if (!dir) throw new Error("Kullanım: node scripts/verify_wiktionary.mjs <indirme klasörü>");
const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/data/${f}`, import.meta.url), "utf8"));
const words = read("vocab.json");
const verbFixes = read("verb_fixes.json");
const posOf = (p) => (p === "noun" || p === "verb" ? p : "other");
const key = (l, p) => `${l}|${p}`;
const wanted = new Set(words.map((w) => key(w.l, w.p)));

async function scan(file, visit) {
  const input = fs.createReadStream(path.join(dir, file)).pipe(zlib.createGunzip());
  for await (const line of readline.createInterface({ input })) {
    const e = JSON.parse(line);
    if (e.lang_code !== "de" || e.pos === "name") continue;
    const k = key(e.word, posOf(e.pos));
    if (wanted.has(k)) visit(k, e);
  }
}

/** Kısa, sözlük karşılığı gibi duran metinler; uzun tanımlar ve çekim notları atılır. */
const short = (s) =>
  s.split(/[,;]/).map((x) => x.replace(/\(.*?\)/g, "").replace(/\.$/, "").trim())
    .filter((x) => x && x.split(/\s+/).length <= 3 && x.length <= 30 && !/[\[\]{}|:=]|çoğul|çekim|belirtir/i.test(x));

const fromTr = new Map(), fromDe = new Map(), aux = new Map();
const add = (map, k, values) => {
  const list = map.get(k) ?? map.set(k, []).get(k);
  for (const v of values) if (!list.some((x) => x.toLocaleLowerCase("tr") === v.toLocaleLowerCase("tr"))) list.push(v);
};

await scan("tr.jsonl.gz", (k, e) => {
  for (const s of e.senses ?? []) if (!s.tags?.includes("form-of") && !s.form_of) for (const g of s.glosses ?? []) add(fromTr, k, short(g));
});
await scan("de.jsonl.gz", (k, e) => {
  const tr = (e.translations ?? []).filter((t) => t.lang_code === "tr" && t.word);
  tr.sort((a, b) => parseInt(a.sense_index ?? 99) - parseInt(b.sense_index ?? 99));
  add(fromDe, k, tr.flatMap((t) => short(t.word)));
  if (e.pos !== "verb") return;
  for (const f of e.forms ?? []) {
    const t = f.tags ?? [];
    if (t.includes("auxiliary") && t.includes("perfect") && !t.includes("infinitive") && (f.form === "haben" || f.form === "sein")) {
      (aux.get(k) ?? aux.set(k, new Set()).get(k)).add(f.form);
    }
  }
});

const norm = (s) => s.toLocaleLowerCase("tr").replace(/\(.*?\)/g, "").trim();
const overlaps = (a, b) => a.some((x) => b.some((y) => norm(x) === norm(y) || (Math.min(norm(x).length, norm(y).length) >= 3 && (norm(x).includes(norm(y)) || norm(y).includes(norm(x))))));

const fixes = {};
const stats = { unverified: 0, confirmed: 0, differ: 0, noSource: 0, guessed: 0, guessedChecked: 0, guessedChanged: 0, trustedDiffer: 0 };
const differ = [];
for (const w of words) {
  const k = key(w.l, w.p);
  const found = [...(fromTr.get(k) ?? []), ...(fromDe.get(k) ?? [])].filter((v, i, a) => a.findIndex((x) => norm(x) === norm(v)) === i);
  const review = () => differ.push({ id: w.id, l: w.l, a: w.a, lv: w.lv, p: w.p, ours: w.tr.slice(0, 4), wiktionary: found.slice(0, 6) });
  if (w.u) stats.unverified++;
  if (!found.length) stats.noSource++;
  if (found.length && overlaps(w.tr, found)) {
    stats.confirmed++;
    // Wiktionary ile uyuşan "doğrulanmadı" anlamı olduğu gibi kalır, işareti kalkar.
    if (w.u) (fixes[w.id] ??= {}).tr = w.tr;
  } else if (w.u) review();
  else if (found.length) { stats.differ++; review(); }

  if (w.p !== "verb" || !w.v) continue;
  const v = verbFixes[w.id] ?? w.v;
  if (v.g) stats.guessed++;
  const a = aux.get(k);
  if (!a) continue;
  const value = a.size === 2 ? "haben/sein" : [...a][0];
  if (!v.g) { if (v.aux !== value) stats.trustedDiffer++; continue; }
  stats.guessedChecked++;
  // İkisi de kullanılıyorsa mevcut tahmin geçerli sayılır; tek yardımcı fiil varsa Perfekt ona göre yazılır.
  const current = v.aux === "sein" ? "sein" : "haben";
  const changed = !a.has(current);
  if (changed) stats.guessedChanged++;
  const pf = value !== "haben/sein" && v.pf ? v.pf.replace(/^(hat\/ist|ist\/hat|hat|ist)(?= )/, value === "sein" ? "ist" : "hat") : v.pf;
  (fixes[w.id] ??= {}).v = { aux: value, pf };
}

fs.writeFileSync(new URL("../src/data/wiktionary_fixes.json", import.meta.url), JSON.stringify(fixes));
fs.writeFileSync(path.join(dir, "differ.json"), JSON.stringify(differ));
console.log(JSON.stringify(stats));
