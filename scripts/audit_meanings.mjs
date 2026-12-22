#!/usr/bin/env node
// Tüm Türkçe anlamları Claude Code ile denetler; yalnızca hatalı olanların düzeltmesi src/data/meaning_review.json'a yazılır.
// Almanca tanım, bağlam olarak Wiktionary'den verilir (önce extract_wiktionary.mjs). Kaldığı yerden devam eder.
// Kullanım: node scripts/audit_meanings.mjs <lemmas.json klasörü> [--model opus] [--batches 999]
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const dir = process.argv[2], MODEL = arg("model", "opus"), BATCH = 80, PARALLEL = 6;
const OUT = "src/data/meaning_review.json", DONE = join(dir, "audit_done.json"), BEFORE = join(dir, "meaning_review_before.json");
const CLAUDE = (process.platform === "win32"
  ? [join(homedir(), ".local/bin/claude.exe"), join(process.env.APPDATA ?? "", "npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe")]
  : [join(homedir(), ".local/bin/claude"), "/opt/homebrew/bin/claude", "/usr/local/bin/claude"]).find(existsSync);
const read = (f) => JSON.parse(readFileSync(f, "utf8"));
if (!existsSync(BEFORE)) copyFileSync(OUT, BEFORE);
const reviewed = read(BEFORE), wikt = read("src/data/wiktionary_fixes.json");
const posOf = (p) => (p === "noun" || p === "verb" ? p : "other");
const gloss = new Map();
for (const l of read(join(dir, "lemmas.json"))) { const k = `${l.w}|${posOf(l.p)}`; if (!gloss.has(k)) gloss.set(k, l.gloss.map((g) => g.slice(0, 110)).join(" / ")); }
const words = read("src/data/vocab.json").map((w) => ({ id: w.id, l: w.a ? `${w.a} ${w.l}` : w.l, p: w.p, tr: reviewed[w.id] ?? wikt[w.id]?.tr ?? w.tr, g: gloss.get(`${w.l}|${w.p}`), ex: w.ex?.[0]?.de }));

const SYSTEM = `Almanca–Türkçe bir öğrenci sözlüğünü denetliyorsun. Her satır: id | kelime | tür | şimdiki Türkçe karşılıklar | Almanca tanım | örnek.
Yalnızca düzeltilmesi gereken satırları döndür. Şu durumlarda düzelt:
- karşılıklardan biri yanlış ya da yanıltıcı (kelimenin böyle bir anlamı yok), yazım hatası var ("dasteklemek"),
- tür uyuşmuyor (fiilin karşılığı isim, ismin karşılığı fiil: lehnen = "arkalık"),
- en yaygın bugünkü anlam eksik ya da ilk sırada değil, karşılık eskimiş veya anlaşılmaz,
- karşılık yerine uzun açıklama yazılmış.
Doğru ve anlaşılır karşılıklara dokunma; yalnızca üslup tercihi için değiştirme.
tr: düzeltilmiş tam liste, 1–3 kısa karşılık, en yaygın anlam önce, fiiller mastar. Doğru olan eski karşılıkları koru. Hata yoksa boş liste döndür.`;
const str = { type: "string" };
const obj = (p) => ({ type: "object", properties: p, required: Object.keys(p), additionalProperties: false });
const SCHEMA = JSON.stringify(obj({ fixes: { type: "array", items: obj({ id: str, tr: { type: "array", items: str } }) } }));
const ask = (prompt) => new Promise((resolve, reject) => {
  const c = spawn(CLAUDE, ["-p", "--output-format", "json", "--json-schema", SCHEMA, "--system-prompt", SYSTEM, "--model", MODEL,
    "--tools", "", "--disallowedTools", "mcp__*", "--max-turns", "4", "--no-session-persistence", prompt],
  { cwd: tmpdir(), windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  let out = "", err = "";
  c.stdout.on("data", (d) => (out += d));
  c.stderr.on("data", (d) => (err += d));
  const t = setTimeout(() => c.kill(), 6 * 60 * 1000);
  c.on("close", () => {
    clearTimeout(t);
    try {
      const d = JSON.parse(out);
      if (d.is_error || !d.structured_output) throw new Error(String(d.result).slice(0, 200));
      resolve(d.structured_output.fixes);
    } catch (e) { reject(new Error(e.message + err.slice(0, 200))); }
  });
});

/** done: id -> düzeltme ya da null (sorun yok). */
const done = existsSync(DONE) ? read(DONE) : {};
const write = () => {
  const fixes = Object.fromEntries(Object.entries(done).filter(([, tr]) => tr));
  writeFileSync(OUT, JSON.stringify({ ...reviewed, ...fixes }));
  return Object.keys(fixes).length;
};
const left = words.filter((w) => !(w.id in done));
const batches = [];
for (let i = 0; i < left.length; i += BATCH) batches.push(left.slice(i, i + BATCH));
batches.length = Math.min(batches.length, Number(arg("batches", 999)));
let fails = 0;
await Promise.all(Array.from({ length: PARALLEL }, async () => {
  while (batches.length && fails < 5) {
    const b = batches.shift();
    try {
      const fixes = new Map((await ask(b.map((w) => [w.id, w.l, w.p, w.tr.join(", "), w.g ?? "-", w.ex ?? "-"].join(" | ")).join("\n"))).map((f) => [f.id, f.tr.map((t) => t.trim()).filter(Boolean)]));
      for (const w of b) { const tr = fixes.get(w.id); done[w.id] = tr?.length && tr.join() !== w.tr.join() ? tr : null; }
      writeFileSync(DONE, JSON.stringify(done));
      console.log(`${Object.keys(done).length}/${words.length} denetlendi, ${write()} düzeltme`);
    } catch (e) { fails++; console.log(`hata: ${e.message}`); }
  }
}));
console.log(`Bitti: ${Object.keys(done).length}/${words.length}, ${write()} düzeltme.`);
