// Arayüz metinleri ve kısayol etiketleri için işletim sistemi ayrımı.
export const isWindows = typeof navigator !== "undefined" && navigator.userAgent.includes("Windows");

export const KEY_STORE = isWindows ? "Windows Kimlik Bilgisi Yöneticisi" : "Anahtar Zinciri";
export const TERMINAL = isWindows ? "PowerShell" : "Terminal";
export const SUBMIT_KEYS = isWindows ? "Ctrl+↵" : "⌘↵";

export const VOICE_INSTALL = isWindows
  ? "Ayarlar → Saat ve dil → Konuşma → Ses ekle bölümünden Almanca (Almanya) sesini indir."
  : "Sistem Ayarları → Erişilebilirlik → Sesli İçerik → Sistem sesi → Sesleri Yönet bölümünden bir Almanca ses (ör. Anna) indir.";
export const VOICE_UPGRADE = isWindows
  ? "Ayarlar → Saat ve dil → Konuşma → Ses ekle bölümünden başka bir Almanca ses dene."
  : "Sistem Ayarları → Erişilebilirlik → Sesli İçerik → Sistem sesi → Sesleri Yönet → Almanca → Petra (Premium) indir.";
