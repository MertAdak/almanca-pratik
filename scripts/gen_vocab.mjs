#!/usr/bin/env node
// Sık geçtiği hâlde veri setinde olmayan kelimeleri ekler: src/data/vocab_extra.json.
// Artikel, çoğul ve fiil formları Wiktionary'den (CC BY-SA); eleme, seviye, Türkçe anlam ve örnekler Claude'dan (claude -p).
// Önce: node scripts/extract_wiktionary.mjs <klasör>. Kaldığı yerden devam eder (<klasör>/vocab_done.json).
// Kullanım: node scripts/gen_vocab.mjs <klasör> [--min 60] [--model opus] [--batches 999] [--dry]
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const dir = process.argv[2];
const MIN = Number(arg("min", 60)), MODEL = arg("model", "opus"), BATCH = 40, PARALLEL = 6;
const OUT = "src/data/vocab_extra.json", DONE = join(dir, "vocab_done.json");
const CANDIDATES = process.platform === "win32"
  ? [join(homedir(), ".local/bin/claude.exe"), join(process.env.APPDATA ?? "", "npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe")]
  : [join(homedir(), ".local/bin/claude"), "/opt/homebrew/bin/claude", "/usr/local/bin/claude"];
const CLAUDE = CANDIDATES.find(existsSync);

const have = new Set(JSON.parse(readFileSync("src/data/vocab.json", "utf8")).map((w) => w.l.toLowerCase()));
const ART = { masculine: "der", feminine: "die", neuter: "das" };

/** Wiktionary kaydından uygulamanın kelime kaydı; biçimleri eksik olan atlanır (null). */
function base(l) {
  const form = (test) => l.forms.find(([f, t]) => f && f !== "—" && test(t.split(" "), f))?.[0];
  if (l.p === "noun") {
    const arts = [...new Set(l.tags.map((t) => ART[t]).filter(Boolean))];
    if (arts.length !== 1) return null;
    const pl = form((t) => t.includes("nominative") && t.includes("plural"));
    // İsimleşmiş sıfat: Wiktionary güçlü biçimi verir (Angehöriger); belirli artikelle zayıf biçim doğrudur (der Angehörige, die Angehörigen).
    const weak = l.w.replace(/[rs]$/, "");
    const adjectival = (arts[0] === "der" && /er$/.test(l.w) && pl === weak) || (arts[0] === "das" && /(er|t|n|ch|g)es$/.test(l.w) && !pl) || (arts[0] === "die" && /e$/.test(l.w) && pl === l.w);
    if (adjectival) return have.has(weak.toLowerCase()) ? null : { l: weak, p: "noun", a: arts[0], ...(pl ? { pl: `${weak}n` } : {}) };
    return { l: l.w, p: "noun", a: arts[0], ...(pl ? { pl: pl.replace(/^die /, "") } : {}) };
  }
  if (l.p === "verb") {
    const pr = l.forms.filter(([, t]) => t === "present").slice(2).at(-1)?.[0];
    const pt = form((t) => t.length === 1 && t[0] === "past");
    const p2 = form((t) => t.includes("participle-2") && t.includes("perfect"));
    const aux = [...new Set(l.forms.filter(([, t]) => t.includes("auxiliary")).map(([f]) => f))].filter((a) => a === "haben" || a === "sein").sort();
    // "ist gestanden" yalnızca güneyde kullanılır; standart biçim haben.
    if (aux.length === 2 && /(stehen|kauern|baumeln)$/.test(l.w)) aux.pop();
    if (!pr || !pt || !p2 || !aux.length) return null;
    return { l: l.w, p: "verb", v: { pr, pt, p2, pf: `${aux.map((a) => (a === "sein" ? "ist" : "hat")).join("/")} ${p2}`, aux: aux.join("/"), g: false } };
  }
  return { l: l.w, p: "other" };
}

const seen = new Set();
const todo = JSON.parse(readFileSync(join(dir, "lemmas.json"), "utf8"))
  .filter((l) => l.f >= MIN && !have.has(l.w.toLowerCase()) && l.gloss.length && !/^[A-ZÄÖÜ]{2}/.test(l.w) && (l.p === "noun") === /^[A-ZÄÖÜ]/.test(l.w))
  .map((l) => ({ ...l, base: base(l) })).filter((l) => l.base)
  // Aynı yazılışta fiil, ortaçtan türeyen sıfattan önce gelir (übertragen, übergeben).
  .sort((a, b) => b.f - a.f || Number(b.p === "verb") - Number(a.p === "verb"))
  .filter((l) => !seen.has(l.w.toLowerCase()) && seen.add(l.w.toLowerCase()));

const done = existsSync(DONE) ? JSON.parse(readFileSync(DONE, "utf8")) : {};
if (process.argv.includes("--rebuild")) { console.log(`${write()} kelime yeniden yazıldı.`); process.exit(); }
const left = todo.filter((l) => !done[l.w]);
console.log(`${todo.length} aday, ${left.length} kaldı.`);

const SYSTEM = `Türkçe konuşan B2 seviyesinde bir Almanca öğrencisinin kelime listesini genişletiyorsun.
Her aday için karar ver:
- keep: Günlük hayatta, işte, haberlerde ya da sınavda (telc B2/C1) işe yarayan, bugün kullanılan bir kelimeyse true.
  Şunlarda false: özel ad, millet/şehir sıfatı, dilbilim ya da dar uzmanlık terimi, eskimiş/bölgesel/kaba/argo kelime, nadir fiil
  (sıklığı başka bir kelimenin çekiminden gelen "heuen", "mannen" gibi), başka kelimenin çekimli biçimi, salt sıfatlaşmış ortaç,
  Türkçesiyle aynı olan ve öğretilecek yanı olmayan uluslararası kelime, anlamı parçalarından hemen çıkan birleşik isim.
- keep false ise lv "C1", tr ve ex boş liste.
- lv: CEFR seviyesi (A1, A2, B1, B2, C1).
- tr: 1–3 kısa Türkçe karşılık (sözlük biçimi, en yaygın anlam önce; fiiller mastar). Açıklama yazma.
- ex: 2 doğal, doğru Almanca cümle (6–14 kelime) ve Türkçe çevirisi. form: kelimenin cümlede aynen geçen biçimi
  (ayrılan fiilde cümledeki parçaları boşlukla: "setzt um").
Kelimeyi yalnızca kendi anlamıyla kullan; başka bir fiilin (ör. "bereiten" yerine "zubereiten") cümlesini yazma.
w alanını aynen geri yaz, her adayı tam bir kez döndür.`;
const str = { type: "string" };
const obj = (p) => ({ type: "object", properties: p, required: Object.keys(p), additionalProperties: false });
const SCHEMA = JSON.stringify(obj({ words: { type: "array", items: obj({
  w: str, keep: { type: "boolean" }, lv: { type: "string", enum: ["A1", "A2", "B1", "B2", "C1"] }, tr: { type: "array", items: str },
  ex: { type: "array", items: obj({ de: str, tr: str, form: str }) },
}) } }));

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
      resolve(d.structured_output.words);
    } catch (e) { reject(new Error(e.message + err.slice(0, 200))); }
  });
});

function write() {
  const rows = todo.filter((l) => done[l.w]?.keep && done[l.w].tr.length && done[l.w].ex.length).map((l) => {
    const d = done[l.w];
    return { id: `w-${l.w}-${l.base.p}`, l: l.w, lv: d.lv, ...l.base, tr: d.tr, ex: d.ex, exGen: 1 };
  });
  writeFileSync(OUT, "[\n" + rows.map((r) => JSON.stringify(r)).join(",\n") + "\n]\n");
  return rows.length;
}

const batches = [];
for (let i = 0; i < left.length; i += BATCH) batches.push(left.slice(i, i + BATCH));
if (process.argv.includes("--dry")) { console.log(todo.filter((_, i) => i % 60 === 0).map((l) => JSON.stringify(l.base)).join("\n")); process.exit(); }
batches.length = Math.min(batches.length, Number(arg("batches", 999)));
let fails = 0;
await Promise.all(Array.from({ length: PARALLEL }, async () => {
  while (batches.length && fails < 5) {
    const b = batches.shift();
    try {
      const res = await ask(b.map((l) => JSON.stringify({ w: l.w, tür: l.p, anlam: l.gloss[0].slice(0, 160), tr: l.tr.slice(0, 3) })).join("\n"));
      const names = new Set(b.map((l) => l.w));
      for (const r of res) if (names.has(r.w)) done[r.w] = r;
      writeFileSync(DONE, JSON.stringify(done));
      console.log(`${Object.keys(done).length}/${todo.length} incelendi, ${write()} kelime`);
    } catch (e) { fails++; console.log(`hata: ${e.message}`); }
  }
}));
console.log(`Bitti: ${write()} yeni kelime.`);
