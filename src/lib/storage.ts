import type { Level } from "../data/vocab";

export type ClaudeModel = "claude-opus-5-5" | "claude-haiku-5-5";

export interface Settings {
  levels: Level[];
  newPerDay: number;
  apiKey: string;
  model: ClaudeModel;
}

export const DEFAULT_SETTINGS: Settings = {
  levels: ["B2"],
  newPerDay: 10,
  apiKey: "",
  model: "claude-opus-5-5",
};

/** Basit anahtar–değer deposu. Testlerde bellek içi sürüm kullanılır. */
export interface KV {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

export const browserKV: KV = {
  get: (k) => localStorage.getItem(k),
  set: (k, v) => localStorage.setItem(k, v),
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

export function loadSettings(kv: KV): Settings {
  return { ...DEFAULT_SETTINGS, ...load<Partial<Settings>>(kv, "settings", {}) };
}

/** Tüm ilerlemeyi tek JSON olarak dışa aktarır (yedek için). */
export function exportAll(kv: KV, keys: string[]): string {
  const out: Record<string, unknown> = {};
  for (const k of keys) out[k] = load(kv, k, null);
  return JSON.stringify(out, null, 2);
}
