// Masaüstünde ilerleme SQLite'ta tutulur: geliştirme ve kurulu uygulama aynı veriyi görür.
// KV eşzamanlı kalsın diye açılışta her şey belleğe okunur, yazmalar sırayla arkadan yazılır.
import { isTauri } from "@tauri-apps/api/core";
import Database from "@tauri-apps/plugin-sql";
import { useBackend } from "./storage";

const PREFIX = "ap.v1.";
const UPSERT = "INSERT INTO kv (key, value) VALUES ($1, $2) ON CONFLICT(key) DO UPDATE SET value = excluded.value";

let pending: Promise<unknown> = Promise.resolve();
/** Bekleyen yazmalar bitince çözülür; sayfa yenilenmeden önce beklenmeli. */
export const flush = () => pending;

/**
 * localStorage'dan veritabanına taşınacak kayıtlar: yalnızca veritabanında olmayanlar, yani var olan
 * kayıt asla ezilmez. API anahtarı taşınmaz (ayrı kayıt ya da eski sürümde ayarların içinde).
 */
export function planImport(local: [string, string][], existing: Set<string>): [string, string][] {
  return local
    .filter(([k]) => k.startsWith(PREFIX) && k !== `${PREFIX}apiKey` && !existing.has(k))
    .map(([k, v]) => {
      if (k !== `${PREFIX}settings`) return [k, v];
      try {
        const { apiKey: _key, ...rest } = JSON.parse(v);
        return [k, JSON.stringify(rest)];
      } catch {
        return [k, v];
      }
    });
}

/** Uygulama çizilmeden önce bir kez çağrılır. Hata fırlatırsa uygulama boş veriyle açılmamalı. */
export async function initStore(): Promise<void> {
  if (!isTauri()) return;
  const db = await Database.load("sqlite:almanca.db");
  await db.execute("CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
  const rows = await db.select<{ key: string; value: string }[]>("SELECT key, value FROM kv");
  const map = new Map(rows.map((r) => [r.key, r.value]));

  // Tek seferlik taşıma; localStorage yedek olarak olduğu gibi bırakılır.
  const missing = planImport(Object.entries(localStorage), new Set(map.keys()));
  if (missing.length) {
    // Tek sorgu: ya hepsi yazılır ya hiçbiri.
    const values = missing.map((_, i) => `($${2 * i + 1}, $${2 * i + 2})`).join(", ");
    await db.execute(`INSERT INTO kv (key, value) VALUES ${values}`, missing.flat());
    for (const [k, v] of missing) map.set(k, v);
  }

  let warned = false;
  useBackend({
    get: (k) => map.get(k) ?? null,
    set: (k, v) => {
      map.set(k, v);
      pending = pending.then(() => db.execute(UPSERT, [k, v])).catch((e) => {
        console.error("Kayıt yazılamadı", e);
        if (!warned) {
          warned = true;
          window.alert(`İlerleme kaydedilemedi: ${e}. Uygulamayı kapatıp yeniden aç.`);
        }
      });
    },
  });
}
