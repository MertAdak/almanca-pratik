import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  dropLegacyApiKey,
  exportAll,
  importAll,
  legacyApiKey,
  load,
  loadSettings,
  memoryKV,
  save,
} from "../storage";

/** Eski sürümdeki gibi anahtarı ayarların içinde tutan depo. */
const legacy = (apiKey: string, newPerDay = 10) => {
  const kv = memoryKV();
  save(kv, "settings", { ...DEFAULT_SETTINGS, apiKey, newPerDay });
  return kv;
};

describe("eski API anahtarı", () => {
  it("loadSettings anahtarı döndürmez, legacyApiKey döndürür", () => {
    const kv = legacy("sk-ant-eski", 7);
    expect(loadSettings(kv)).not.toHaveProperty("apiKey");
    expect(loadSettings(kv).newPerDay).toBe(7);
    expect(legacyApiKey(kv)).toBe("sk-ant-eski");
  });

  it("dropLegacyApiKey anahtarı siler, ayarları korur", () => {
    const kv = legacy("sk-ant-eski", 7);
    dropLegacyApiKey(kv);
    expect(legacyApiKey(kv)).toBe("");
    expect(JSON.stringify(load(kv, "settings", {}))).not.toContain("sk-ant");
    expect(loadSettings(kv).newPerDay).toBe(7);
  });
});

describe("yedek", () => {
  it("API anahtarını dışa aktarmaz", () => {
    const json = exportAll(legacy("sk-ant-test", 7));
    expect(json).not.toContain("sk-ant-test");
    expect(json).not.toContain("apiKey");
    expect(JSON.parse(json).settings.newPerDay).toBe(7);
  });

  it("geri yüklerken anahtarı ayarlara yazmaz, eski yedekteki anahtarı döner", () => {
    const kv = memoryKV();
    const old = JSON.stringify({ settings: { ...DEFAULT_SETTINGS, apiKey: "sk-ant-eski", newPerDay: 7 } });
    expect(importAll(kv, old)).toBe("sk-ant-eski");
    expect(legacyApiKey(kv)).toBe("");
    expect(loadSettings(kv).newPerDay).toBe(7);
  });

  it("yeni yedekte anahtar yoksa boş döner", () => {
    expect(importAll(memoryKV(), exportAll(legacy("sk-ant-x")))).toBe("");
  });
});
