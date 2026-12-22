#!/usr/bin/env node
// Wiktionary ile uyuşmayan ya da doğrulanmamış Türkçe anlamları Claude Code (claude -p) ile inceler.
// Girdi: verify_wiktionary.mjs'in yazdığı differ.json. Kaldığı yerden devam eder.
// Kullanım: node scripts/review_meanings.mjs <differ.json> [--model sonnet]

import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const INPUT = process.argv[2];
const i = process.argv.indexOf("--model");
const MODEL = i > 0 ? process.argv[i + 1] : "sonnet";
const OUT = "src/data/meaning_review.json";
const BATCH = 100;
// Windows'ta yalnızca claude.exe çalıştırılır (.cmd sarmalayıcısı argümanları bozar).
const CANDIDATES = process.platform === "win32"
  ? [join(homedir(), ".local/bin/claude.exe"), join(process.env.APPDATA ?? "", "npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe")]
  : [join(homedir(), ".local/bin/claude"), "/opt/homebrew/bin/claude", "/usr/local/bin/claude"];
const CLAUDE = CANDIDATES.find(existsSync);
if (!CLAUDE) { console.error("Claude Code bulunamadı."); process.exit(1); }

const SYSTEM = `Almanca-Türkçe sözlük editörüsün. Her satırda bir Almanca kelime, bizim Türkçe anlamlarımız ve Türkçe Wiktionary adayları var.
Her satır için bir Türkçe öğrencisine gösterilecek en doğru 1-4 kısa anlamı ver, en yaygın olan önce.
- Bizim anlamlarımız doğru ve güncelse AYNEN koru.
- Wiktionary adayları eksik, eski ya da yanlış olabilir; körü körüne alma.
- Güncel, günlük Türkçe kullan; uzun tanım yazma. İsimlerde verilen artikele uyan anlamı ver.`;

const SCHEMA = JSON.stringify({
  type: "object",
  properties: { items: { type: "array", items: { type: "object", properties: { id: { type: "string" }, tr: { type: "array", items: { type: "string" } } }, required: ["id", "tr"], additionalProperties: false } } },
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

const done = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
const todo = JSON.parse(readFileSync(INPUT, "utf8")).filter((w) => !done[w.id]);
console.log(`${todo.length} kelime incelenecek. Model: ${MODEL}`);
for (let n = 0; n < todo.length; n += BATCH) {
  const batch = todo.slice(n, n + BATCH);
  const lines = batch.map((w) => `${w.id}\t${w.p === "noun" && w.a ? w.a + " " : ""}${w.l}\t(${w.p}, ${w.lv})\tbizim: ${w.ours.join(", ")}\twiktionary: ${w.wiktionary.join(", ") || "-"}`);
  try {
    for (const it of await run(lines.join("\n"))) {
      const tr = it.tr.map((t) => t.trim()).filter(Boolean).slice(0, 4);
      if (tr.length && batch.some((w) => w.id === it.id)) done[it.id] = tr;
    }
  } catch (e) {
    console.log(`Hata: ${e.message}. Durdu; aynı komutla devam edebilirsin.`);
    break;
  }
  writeFileSync(OUT, JSON.stringify(done));
  console.log(`${Math.min(n + BATCH, todo.length)}/${todo.length}`);
}
