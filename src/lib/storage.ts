import type { CoverId } from "./covers";
import type { ThemeId } from "./theme";
import type { Level } from "../data/vocab";

export type ClaudeModel = "claude-opus-5-5" | "claude-haiku-5-5";
/** Cümle kontrolü yolu: Claude Pro üyeliği (Claude Code üzerinden) ya da API anahtarı. */
export type Checker = "claude-code" | "api";

export interface Settings {
  levels: Level[];
  newPerDay: number;
  model: ClaudeModel;
  checker: Checker;
  cover: CoverId;
  /** cover "ozel" iken kullanılan renk (#rrggbb). */
  customCover: string;
  theme: ThemeId;
}

export const DEFAULT_SETTINGS: Settings = {
  levels: ["B2"],
  newPerDay: 10,
  model: "claude-opus-5-5",
  checker: "claude-code",
  cover: "turkuaz",
  customCover: "#0a7f8b",
  theme: "system",
};

/** Basit anahtar–değer deposu. Testlerde bellek içi sürüm kullanılır. */
export interface KV {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

// Tarayıcıda localStorage; masaüstü uygulamasında açılışta SQLite ile değiştirilir (db.ts).
let backend: KV = {
  get: (k) => localStorage.getItem(k),
  set: (k, v) => localStorage.setItem(k, v),
};

export const useBackend = (kv: KV) => { backend = kv; };

export const browserKV: KV = {
  get: (k) => backend.get(k),
  set: (k, v) => backend.set(k, v),
};

export function memoryKV(): KV {
  const m = new Map<string, string>();
  return { get: (k) => m.get(k) ?? null, set: (k, v) => void m.set(k, v) };
}

const PREFIX = "ap.v1.";

export function load<T>(kv: KV, key: string, fallback: T): T {
  const s = kv.get(PREFIX + key);
  if (!s) return fallback;
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}

export function save<T>(kv: KV, key: string, value: T): void {
  kv.set(PREFIX + key, JSON.stringify(value));
}

/** Eski sürümler API anahtarını ayarların içinde (düz metin) tutuyordu. */
type StoredSettings = Partial<Settings> & { apiKey?: string };

export function loadSettings(kv: KV): Settings {
  const { apiKey: _legacy, ...rest } = load<StoredSettings>(kv, "settings", {});
  return { ...DEFAULT_SETTINGS, ...rest };
}

/** Ayarlarda kalmış eski API anahtarı (yoksa boş). */
export function legacyApiKey(kv: KV): string {
  return load<StoredSettings>(kv, "settings", {}).apiKey ?? "";
}

/** Eski anahtarı ayarlardan siler. Anahtar güvenli depoya yazıldıktan sonra çağrılmalı. */
export function dropLegacyApiKey(kv: KV): void {
  save(kv, "settings", loadSettings(kv));
}

const BACKUP_KEYS = ["settings", "srs", "submissions", "games", "xp", "verbPrefs", "grammar", "meanings"];

/** Tüm ilerlemeyi tek JSON olarak dışa aktarır (yedek için). API anahtarı yedeğe yazılmaz. */
export function exportAll(kv: KV): string {
  const out: Record<string, unknown> = {};
  for (const k of BACKUP_KEYS) out[k] = load(kv, k, null);
  if (out.settings) out.settings = { ...(out.settings as StoredSettings), apiKey: undefined };
  return JSON.stringify(out, null, 2);
}

/**
 * Yedeği geri yükler; anahtar ayarlara yazılmaz. Eski yedeklerde API anahtarı olabilir:
 * onu döner (yoksa boş), güvenli depoya yazıp yazmamak çağıranın işi. JSON bozuksa hata fırlatır.
 */
export function importAll(kv: KV, json: string): string {
  const data = JSON.parse(json);
  let backupKey = "";
  for (const k of BACKUP_KEYS) {
    if (!data[k]) continue;
    if (k === "settings") {
      const { apiKey, ...rest } = data[k] as StoredSettings;
      backupKey = apiKey ?? "";
      save(kv, k, rest);
    } else {
      save(kv, k, data[k]);
    }
  }
  return backupKey;
}
