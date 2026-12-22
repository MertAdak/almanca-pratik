#!/usr/bin/env node
// Eş/zıt anlamlı bağlarda, bağlama uyan Türkçe karşılığı seçer (gehen ~ abhauen: "kesmek" değil "çekip gitmek").
// Ortak Türkçe karşılığı olan bağlar uygulamada kendiliğinden doğru gösterilir; yalnızca kalanlar Claude Code'a sorulur.
// Çıktı: src/data/relation_glosses.json { kelimeId: { bağlıId: "karşılık" | "" } }; "" bağ yanlış ya da yanıltıcı, gösterilmez.
// Kaldığı yerden devam eder. Kullanım: node scripts/gen_relation_glosses.mjs [--model sonnet] [--batches 999] [--count]
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const MODEL = arg("model", "sonnet"), BATCH = 100, PARALLEL = 6, OUT = "src/data/relation_glosses.json";
const CLAUDE = (process.platform === "win32"
  ? [join(homedir(), ".local/bin/claude.exe"), join(process.env.APPDATA ?? "", "npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe")]
  : [join(homedir(), ".local/bin/claude"), "/opt/homebrew/bin/claude", "/usr/local/bin/claude"]).find(existsSync);
const read = (f) => JSON.parse(readFileSync(f, "utf8"));
const fixed = read("src/data/meaning_review.json"), wikt = read("src/data/wiktionary_fixes.json"), relations = read("src/data/relations.json");
const words = new Map([...read("src/data/vocab.json"), ...read("src/data/vocab_extra.json")].map((w) => [w.id, { ...w, tr: fixed[w.id] ?? wikt[w.id]?.tr ?? w.tr }]));
const done = existsSync(OUT) ? read(OUT) : {};

const pairs = [];
for (const [id, r] of Object.entries(relations)) for (const [k, ids] of [["eş", r.s], ["zıt", r.a]]) for (const o of ids ?? []) {
  const a = words.get(id), b = words.get(o);
  if (!a || !b || done[id]?.[o] !== undefined) continue;
  if (k === "eş" && b.tr.some((t) => a.tr.includes(t))) continue;
  // Tek karşılıklı kelimede seçilecek başka anlam yoktur, zıtta ilk anlam yeterli sayılır.
  if (k === "zıt" && b.tr.length === 1) continue;
  pairs.push({ id, o, k, a, b });
}
console.log(`${pairs.length} bağ sorulacak. Model: ${MODEL}`);
if (process.argv.includes("--count")) process.exit();

const SYSTEM = `Almanca öğrenen bir Türk için kelime bağlarını düzenliyorsun. Her satır: no | kelime: Türkçesi | eş ya da zıt | bağlı kelime: Türkçesi.
Her satır için bağlı kelimenin, BU bağdaki anlamına uyan kısa Türkçe karşılığını yaz (1–3 kelime, fiiller mastar).
Örnek: gehen: gitmek | eş | abhauen: kesmek, kaçmak → "çekip gitmek". Verilen karşılıklardan biri uyuyorsa onu aynen kullan.
Bağ yalnızca çok dar, eskimiş ya da mecazi bir anlamda geçerliyse ve öğrenciyi yanıltacaksa tr alanını boş bırak.
Her numarayı tam bir kez döndür.`;
const SCHEMA = JSON.stringify({
  type: "object", required: ["items"], additionalProperties: false,
  properties: { items: { type: "array", items: { type: "object", required: ["n", "tr"], additionalProperties: false, properties: { n: { type: "integer" }, tr: { type: "string" } } } } },
});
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
      resolve(d.structured_output.items);
    } catch (e) { reject(new Error(e.message + err.slice(0, 200))); }
  });
});

const batches = [];
for (let i = 0; i < pairs.length; i += BATCH) batches.push(pairs.slice(i, i + BATCH));
batches.length = Math.min(batches.length, Number(arg("batches", 999)));
let fails = 0, n = 0;
await Promise.all(Array.from({ length: PARALLEL }, async () => {
  while (batches.length && fails < 5) {
    const b = batches.shift();
    try {
      for (const it of await ask(b.map((p, i) => `${i + 1} | ${p.a.l}: ${p.a.tr.join(", ")} | ${p.k} | ${p.b.l}: ${p.b.tr.join(", ")}`).join("\n"))) {
        const p = b[it.n - 1];
        if (p) (done[p.id] ??= {})[p.o] = it.tr.trim();
      }
      writeFileSync(OUT, "{\n" + Object.entries(done).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n") + "\n}\n");
      console.log(`${(n += b.length)}/${pairs.length}`);
    } catch (e) { fails++; console.log(`hata: ${e.message}`); }
  }
}));
console.log("Bitti.");
