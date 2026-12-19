import { invoke, isTauri } from "@tauri-apps/api/core";

// Uygulamada API anahtarı işletim sisteminin anahtar deposunda (macOS: Anahtar Zinciri, Windows: Kimlik Bilgisi Yöneticisi) tutulur.
// Sadece tarayıcıda (`npm run dev`) çalışırken o depo yok; o zaman localStorage kullanılır.
const DEV_KEY = "ap.v1.apiKey";

export async function readApiKey(): Promise<string> {
  if (isTauri()) return (await invoke<string | null>("get_api_key")) ?? "";
  return localStorage.getItem(DEV_KEY) ?? "";
}

/** Boş anahtar kaydı siler. */
export async function writeApiKey(key: string): Promise<void> {
  if (isTauri()) return invoke("set_api_key", { key });
  if (key) localStorage.setItem(DEV_KEY, key);
  else localStorage.removeItem(DEV_KEY);
}
