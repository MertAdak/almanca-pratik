#!/usr/bin/env node
// A1–B1 kelimelerinin (İngilizce çevirili) örnek cümlelerini Türkçeye çevirir: bu bilgisayardaki Claude Code'u
// (Claude Pro oturumu) `claude -p` ile çağırır. Kaldığı yerden devam eder.
// Çıktı: { kelimeId: ["1. cümlenin çevirisi", "2. cümlenin çevirisi"] } (vocab.json'daki ex sırasıyla)
//
// Kullanım: node scripts/translate_examples.mjs [--limit N] [--batch 80] [--model sonnet] [--parallel 6] [--out src/data/examples_tr.json]

import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : def;
};
const LIMIT = Number(arg("limit", "100000"));
const BATCH = Number(arg("batch", "80"));
const MODEL = arg("model", "sonnet");
const OUT = arg("out", "src/data/examples_tr.json");
const PARALLEL = Number(arg("parallel", "6"));
// Windows'ta yalnızca claude.exe çalıştırılır (.cmd sarmalayıcısı argümanları bozar).
const CLAUDE = (process.platform === "win32"
  ? [join(homedir(), ".local/bin/claude.exe"), join(process.env.APPDATA ?? "", "npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe")]
  : [join(homedir(), ".local/bin/claude"), "/opt/homebrew/bin/claude", "/usr/local/bin/claude"]).find(existsSync);
if (!CLAUDE) { console.error("Claude Code bulunamadı."); process.exit(1); }

const SYSTEM = `Almanca örnek cümleleri Türkçeye çeviren bir çevirmensin. Okuyucu Almanca öğrenen bir Türk.
- Doğal, akıcı Türkçe; anlamı tam koru, cümleyi kısaltma ya da açıklama ekleme.
- Hedef kelimenin anlamı çeviride açıkça görünsün.
- Her satırın "key" değerini aynen geri döndür.`;

const SCHEMA = JSON.stringify({
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: { key: { type: "string" }, tr: { type: "string" } },
        required: ["key", "tr"],
        additionalProperties: false,
      },
    },
  },
  required: ["items"],
  additionalProperties: false,
});

function run(prompt) {
  return new Promise((resolve, reject) => {
    const child = spawn(CLAUDE, [
      "-p", "--output-format", "json", "--json-schema", SCHEMA,
      "--system-prompt", SYSTEM, "--model", MODEL,
      "--tools", "", "--disallowedTools", "mcp__*", "--max-turns", "4", "--no-session-persistence",
      prompt,
    ], { cwd: tmpdir(), windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let out = "", err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    const timer = setTimeout(() => child.kill(), 10 * 60 * 1000);
    child.on("close", () => {
      clearTimeout(timer);
      try {
        const data = JSON.parse(out);
        if (data.is_error || !data.structured_output) reject(new Error(String(data.result || "boş cevap").slice(0, 300)));
        else resolve(data.structured_output.items);
      } catch {
        reject(new Error((out || err).slice(0, 300)));
      }
    });
  });
}

// Hedef kelimenin düzeltilmiş anlamı kullanılır.
const fixed = JSON.parse(readFileSync("src/data/meaning_review.json", "utf8"));
const vocab = JSON.parse(readFileSync("src/data/vocab.json", "utf8")).map((w) => ({ ...w, tr: fixed[w.id] ?? w.tr }));
const done = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
// Çevrilecek her cümle ayrı satır: key = "kelimeId#sıra".
const rows = vocab
  .filter((w) => w.ex?.length && !done[w.id])
  .flatMap((w) => w.ex.map((e, i) => ({ key: `${w.id}#${i}`, id: w.id, n: w.ex.length, w, de: e.de })))
  .slice(0, LIMIT);
console.log(`${Object.keys(done).length} kelime hazır, ${rows.length} cümle kaldı. Model: ${MODEL}`);

const save = () => {
  writeFileSync(OUT + ".tmp", JSON.stringify(done, null, 0));
  renameSync(OUT + ".tmp", OUT);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const partial = {};

async function translate(i) {
  const batch = rows.slice(i, i + BATCH);
  const lines = batch.map((r) => `${r.key}\t[${r.w.l}: ${r.w.tr.slice(0, 2).join(", ")}]\t${r.de}`);
  const prompt = `Şu cümleleri Türkçeye çevir (key, [hedef kelime: anlamı], cümle):\n${lines.join("\n")}`;
  for (let attempt = 1; ; attempt++) {
    try {
      const items = await run(prompt);
      for (const it of items) {
        const r = batch.find((b) => b.key === it.key);
        if (!r || !it.tr?.trim()) continue;
        (partial[r.id] ??= [])[Number(it.key.split("#")[1])] = it.tr.trim();
      }
      // Bir kelimenin bütün cümleleri çevrildiyse kaydedilir; eksikse bir sonraki çalıştırmada yeniden denenir.
      for (const r of batch) {
        const p = partial[r.id];
        if (p && p.filter(Boolean).length === r.n) done[r.id] = p;
      }
      save();
      console.log(`[${new Date().toLocaleTimeString("tr-TR")}] ${Math.min(i + BATCH, rows.length)}/${rows.length} cümle`);
      break;
    } catch (e) {
      const wait = /limit|usage|rate/i.test(e.message) ? 15 * 60 * 1000 : Math.min(60_000 * attempt, 5 * 60_000);
      console.log(`Hata (deneme ${attempt}): ${e.message} — ${Math.round(wait / 60000)} dk sonra tekrar.`);
      if (attempt >= 8) { console.log("Bu parti atlandı."); break; }
      await sleep(wait);
    }
  }
}
let nextRow = 0;
await Promise.all(Array.from({ length: PARALLEL }, async () => {
  while (nextRow < rows.length) { const i = nextRow; nextRow += BATCH; await translate(i); }
}));
console.log(`Bitti: ${Object.keys(done).length} kelimenin çevirisi var.`);
