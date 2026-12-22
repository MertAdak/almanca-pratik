// Almanca Wiktionary dökümünden kelime zenginleştirme için gereken alanları çıkarır (tek geçiş).
// Kullanım: node scripts/extract_wiktionary.mjs <de.jsonl.gz klasörü>  ->  <klasör>/lemmas.json
// Sıklık, dökümdeki örnek cümlelerde geçme sayısından hesaplanır (çekimli biçimler köke sayılır).
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import zlib from "node:zlib";

const dir = process.argv[2];
if (!dir) throw new Error("Kullanım: node scripts/extract_wiktionary.mjs <klasör>");
const POS = new Set(["noun", "verb", "adj", "adv"]);
const counts = new Map(), formOf = new Map(), lemmas = [];
const input = fs.createReadStream(path.join(dir, "de.jsonl.gz")).pipe(zlib.createGunzip({ chunkSize: 1 << 20 }));
for await (const line of readline.createInterface({ input })) {
  // JSON.parse pahalı: Almanca olmayan satırlar önce elenir.
  if (!line.includes('"lang_code": "de"') && !line.includes('"lang_code":"de"')) continue;
  const e = JSON.parse(line);
  if (e.lang_code !== "de") continue;
  const senses = e.senses ?? [];
  for (const s of senses) for (const x of s.examples ?? []) for (const t of (x.text ?? "").match(/[A-Za-zÄÖÜäöüß]+/g) ?? []) counts.set(t, (counts.get(t) ?? 0) + 1);
  const base = senses.find((s) => s.form_of?.length)?.form_of[0].word;
  if (base) { if (!formOf.has(e.word)) formOf.set(e.word, base); continue; }
  if (!POS.has(e.pos) || /[^A-Za-zÄÖÜäöüß]/.test(e.word) || e.word.length < 3) continue;
  const names = (k) => [...new Set((e[k] ?? []).map((x) => x.word).filter(Boolean))].slice(0, 60);
  lemmas.push({
    w: e.word, p: e.pos, tags: e.tags ?? [],
    gloss: senses.flatMap((s) => s.glosses ?? []).slice(0, 2), stags: senses[0]?.tags ?? [],
    tr: [...new Set((e.translations ?? []).filter((t) => t.lang_code === "tr" && t.word).map((t) => t.word))].slice(0, 5),
    syn: names("synonyms"), ant: names("antonyms"), der: names("derived"),
    forms: (e.pos === "verb" || e.pos === "noun") ? (e.forms ?? []).slice(0, 14).map((f) => [f.form, (f.tags ?? []).join(" ")]) : [],
  });
}
const freq = new Map();
for (const [t, n] of counts) {
  // Cümle başındaki büyük harf: biçim tanınmıyorsa küçük harflisine bakılır.
  const known = formOf.get(t) ?? formOf.get(t.toLowerCase()) ?? t;
  freq.set(known, (freq.get(known) ?? 0) + n);
}
for (const l of lemmas) l.f = freq.get(l.w) ?? 0;
fs.writeFileSync(path.join(dir, "lemmas.json"), JSON.stringify(lemmas));
console.log(`${lemmas.length} kök yazıldı.`);
