#!/usr/bin/env node
// Gramer konularının ayrıntılı anlatımını Claude Code (claude -p) ile üretir: src/data/grammar_lessons.json.
// Kaldığı yerden devam eder; var olan konu yeniden istenmez.
// Kullanım: node scripts/gen_lessons.mjs [--model opus] [--only konu-id]

import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : def;
};
const MODEL = arg("model", "opus");
const ONLY = arg("only", "");
const OUT = "src/data/grammar_lessons.json";
// Windows'ta yalnızca claude.exe çalıştırılır (.cmd sarmalayıcısı argümanları bozar).
const CANDIDATES = process.platform === "win32"
  ? [join(homedir(), ".local/bin/claude.exe"), join(process.env.APPDATA ?? "", "npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe")]
  : [join(homedir(), ".local/bin/claude"), "/opt/homebrew/bin/claude", "/usr/local/bin/claude"];
const CLAUDE = CANDIDATES.find(existsSync);
if (!CLAUDE) { console.error("Claude Code bulunamadı."); process.exit(1); }

const SYSTEM = `Türkçe konuşan bir öğrenci için Almanca gramer konu anlatımı yazan deneyimli bir öğretmensin.
Anlatım Türkçe, örnekler Almanca ve Türkçe çevirili olsun. Hiç bilmeyen biri okuyunca konuyu anlayabilmeli.
Yapı:
- sections: 4–6 bölüm. Sırayla: ne işe yarar ve ne zaman kullanılır (Türkçeyle karşılaştır); nasıl kurulur (adım adım);
  ayrıntılar, istisnalar ve sık kullanılan kalıplar; karıştırılan konularla farkı.
  Her bölümde "text" 2–5 cümlelik sade paragraflar (paragrafları \\n ile ayır), 2–5 örnek; gerekiyorsa "table"
  (ilk satır başlık, tüm satırlar aynı sayıda hücre; gerekmiyorsa boş liste).
- mistakes: Türk öğrencilerin yaptığı 3–5 tipik hata: yanlış cümle, doğrusu, neden.
- summary: konuyu özetleyen 3–6 kısa madde.
Kurallar: Markdown ve emoji kullanma, düz metin yaz. Terimleri ilk geçtiği yerde kısaca açıkla.
Yazdığın her Almanca cümlenin dilbilgisi açısından doğru olduğundan emin ol. Emin olmadığın kuralı yazma.`;

const str = { type: "string" };
const obj = (properties) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const list = (items) => ({ type: "array", items });
const SCHEMA = JSON.stringify(obj({
  sections: list(obj({ heading: str, text: str, table: list(list(str)), examples: list(obj({ de: str, tr: str })) })),
  mistakes: list(obj({ wrong: str, right: str, why: str })),
  summary: list(str),
}));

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
        else resolve(data.structured_output);
      } catch {
        reject(new Error((out || err).slice(0, 300)));
      }
    });
  });
}

const { topics } = JSON.parse(readFileSync("src/data/grammar.json", "utf8"));
const done = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
const todo = topics.filter((t) => (ONLY ? t.id === ONLY : !done[t.id]));
console.log(`${todo.length} konu yazılacak. Model: ${MODEL}`);
for (const t of todo) {
  const prompt = `Konu: ${t.title} (CEFR ${t.level}). Kısa özeti: ${t.intro}
Anlatımdan sonra öğrenci şu soruları çözecek; anlatım bunları çözmeye yetmeli ama cevapları tek tek verme:
${t.questions.map((q) => `- ${q.text} [${q.options.join(" / ")}]`).join("\n")}`;
  try {
    done[t.id] = await run(prompt);
    writeFileSync(OUT, JSON.stringify(done, null, 1) + "\n");
    console.log(`${t.id} hazır`);
  } catch (e) {
    console.log(`${t.id} hata: ${e.message}`);
  }
}
console.log(`Bitti: ${Object.keys(done).length}/${topics.length} konu.`);
