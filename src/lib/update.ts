// Sürüm kontrolü ve güncelleme (src-tauri/src/update.rs). Yalnızca masaüstü uygulamasında çalışır.
import { invoke, isTauri } from "@tauri-apps/api/core";

/** GitHub'daki daha yeni sürüm; yoksa ya da bakılamadıysa (ör. çevrimdışı) null. */
export async function checkUpdate(): Promise<string | null> {
  if (!isTauri()) return null;
  try {
    return await invoke<string | null>("update_check");
  } catch (e) {
    console.warn("Sürüm kontrolü yapılamadı", e);
    return null;
  }
}

/** Güncelleme betiğini terminalde açar. Hata olursa fırlatır. */
export const startUpdate = () => invoke<void>("update_start");
