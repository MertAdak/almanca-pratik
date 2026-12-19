#!/usr/bin/env node
// Örneği olmayan kelimelere (A1–C1) örnek cümle üretir: bu bilgisayardaki Claude Code'u (Claude Pro oturumu) `claude -p` ile çağırır.
// Kaldığı yerden devam eder: sonuçlar her istekten sonra çıktı dosyasına yazılır, var olan kelimeler atlanır.
//
// Kullanım: node scripts/gen_examples.mjs [--limit N] [--batch 50] [--model sonnet] [--out src/data/examples.json]

import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : def;
};
const LIMIT = Number(arg("limit", "100000"));
const BATCH = Number(arg("batch", "50"));
const MODEL = arg("model", "sonnet");
const OUT = arg("out", "src/data/examples.json");
// Windows'ta yalnızca claude.exe çalıştırılır (.cmd sarmalayıcısı argümanları bozar).
const CANDIDATES = process.platform === "win32"
  ? [join(homedir(), ".local/bin/claude.exe"), join(process.env.APPDATA ?? "", "npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe")]
  : [join(homedir(), ".local/bin/claude"), "/opt/homebrew/bin/claude", "/usr/local/bin/claude"];
const CLAUDE = CANDIDATES.find(existsSync);
if (!CLAUDE) { console.error("Claude Code bulunamadı."); process.exit(1); }

const SYSTEM = `Sen Türkçe konuşan, TELC C1'e hazırlanan bir öğrenci için Almanca örnek cümle yazan bir öğretmensin.
Her satırda kelimenin CEFR seviyesi verilir; cümlenin sözcük ve yapı zorluğu o seviyeyi aşmasın.
Her kelime için 2 örnek cümle yaz.
Kurallar:
- Cümle, verilen Türkçe anlamdaki kullanımı göstersin (kelimenin başka anlamını değil).
- Doğal, güncel Almanca; günlük hayat, iş, haberler, toplum gibi bağlamlar. A1–A2 için 4–9 kelimelik basit cümle, B1 için 6–12, B2–C1 için 7–16 kelime.
- Kelime cümlede mutlaka geçsin (çekimli hali olabilir). "form" alanına cümlede geçtiği biçimi AYNEN, bitişik tek parça olarak yaz.
  Ayrılan ön ekli fiillerde ilk cümlede fiili ayrılmayacak şekilde kullan (ör. Perfekt ya da yan cümle), böylece form bitişik olsun.
- İsimlerde artikelin doğru kullanıldığından emin ol.
- "tr": cümlenin doğal Türkçe çevirisi.
- Kaba, cinsel, şiddet içeren ya da siyasi açıdan taraflı içerik yok. Gerçek kişi adı kullanma.`;

const SCHEMA = JSON.stringify({
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          examples: {
            type: "array",
            items: {
              type: "object",
              properties: { de: { type: "string" }, tr: { type: "string" }, form: { type: "string" } },
              required: ["de", "tr", "form"],
              additionalProperties: false,
            },
          },
        },
        required: ["id", "examples"],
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

const vocab = JSON.parse(readFileSync("src/data/vocab.json", "utf8"));
const done = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
const todo = vocab.filter((w) => !w.ex?.length && !done[w.id]).slice(0, LIMIT);
console.log(`${Object.keys(done).length} kelime hazır, ${todo.length} kelime kaldı. Model: ${MODEL}`);

const save = () => {
  writeFileSync(OUT + ".tmp", JSON.stringify(done, null, 0));
  renameSync(OUT + ".tmp", OUT);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (let i = 0; i < todo.length; i += BATCH) {
  const batch = todo.slice(i, i + BATCH);
  const lines = batch.map((w) => {
    const head = w.p === "noun" && w.a ? `${w.a} ${w.l}` : w.l;
    return `${w.id}\t${w.lv}\t${head}\t(${w.p})\t${w.tr.slice(0, 3).join(", ")}`;
  });
  const prompt = `Şu kelimeler için örnek cümle yaz (id, seviye, kelime, tür, Türkçe anlam):\n${lines.join("\n")}`;
  for (let attempt = 1; ; attempt++) {
    try {
      const items = await run(prompt);
      let kept = 0;
      for (const it of items) {
        const w = batch.find((b) => b.id === it.id);
        if (!w) continue;
        // Yalnızca "form"u cümlede gerçekten geçen örnekler tutulur.
        const ok = it.examples.filter((e) => e.de && e.tr && e.form && e.de.includes(e.form)).slice(0, 2);
        if (ok.length) { done[w.id] = ok; kept++; }
      }
      save();
      console.log(`[${new Date().toLocaleTimeString("tr-TR")}] ${Math.min(i + BATCH, todo.length)}/${todo.length} · bu partide ${kept}/${batch.length}`);
      break;
    } catch (e) {
      const wait = /limit|usage|rate/i.test(e.message) ? 15 * 60 * 1000 : Math.min(60_000 * attempt, 5 * 60_000);
      console.log(`Hata (deneme ${attempt}): ${e.message} — ${Math.round(wait / 60000)} dk sonra tekrar.`);
      if (attempt >= 8) { console.log("Bu parti atlandı."); break; }
      await sleep(wait);
    }
  }
}
console.log(`Bitti: ${Object.keys(done).length} kelimenin örneği var.`);
