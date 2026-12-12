import { useRef, useState } from "react";
import { MODEL_LABELS } from "../lib/claude";
import { browserKV, exportAll, importAll, type ClaudeModel, type Settings } from "../lib/storage";

interface PendingRestore { name: string; json: string; cards: number }

export function SettingsView(props: {
  settings: Settings;
  setSettings: (s: Settings) => void;
  apiKey: string;
  setApiKey: (k: string) => Promise<void>;
  apiKeyError: string | null;
}) {
  const { settings } = props;
  // null: alana dokunulmadı. Anahtar açılışta geç yüklenebilir; dokunulmadıysa kayıtlı anahtar korunur.
  const [keyDraft, setKeyDraft] = useState<string | null>(null);
  const [keyMsg, setKeyMsg] = useState("");
  const [backupMsg, setBackupMsg] = useState("");
  const [pending, setPending] = useState<PendingRestore | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function saveKey() {
    try {
      await props.setApiKey(keyDraft ?? "");
      setKeyMsg(keyDraft ? "Anahtar kaydedildi." : "Anahtar silindi.");
      setKeyDraft(null);
    } catch {
      setKeyMsg("Anahtar Anahtar Zinciri'ne kaydedilemedi. macOS izin sorduysa izin verip tekrar dene.");
    }
  }

  function backup() {
    const blob = new Blob([exportAll(browserKV)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `almanca-pratik-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setBackupMsg("Yedek indirildi.");
  }

  async function pick(file: File) {
    setBackupMsg("");
    try {
      const json = await file.text();
      const data = JSON.parse(json);
      if (!data || typeof data !== "object" || !("srs" in data || "settings" in data)) throw new Error();
      setPending({ name: file.name, json, cards: Object.keys(data.srs?.cards ?? {}).length });
    } catch {
      setBackupMsg("Bu dosya Almanca Pratik yedeği değil ya da bozuk. Ayarlar'daki \"Dışa aktar\" ile alınmış bir .json dosyası seç.");
    }
  }

  async function restore() {
    if (!pending) return;
    const backupKey = importAll(browserKV, pending.json);
    // Eski yedekteki anahtar yalnızca bu bilgisayarda anahtar yoksa kullanılır.
    if (backupKey && !props.apiKey) await props.setApiKey(backupKey).catch(() => {});
    location.reload();
  }

  return (
    <>
      <header className="page-head"><h2>Ayarlar</h2></header>
      <label className="field">
        Günlük yeni kelime sayısı
        <input type="number" min={0} max={100} value={settings.newPerDay}
          onChange={(e) => props.setSettings({ ...settings, newPerDay: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} />
      </label>

      <h3>Claude (isteğe bağlı)</h3>
      <p className="small muted">
        Cümle kontrolü için bir Anthropic API anahtarı gerekir. API, claude.ai aboneliğinden ayrı ve kullandıkça
        ücretlendirilir. Anahtar bu bilgisayarın Anahtar Zinciri'nde saklanır, yedeğe yazılmaz ve sadece
        Anthropic'e gönderilir.
      </p>
      {props.apiKeyError ? <div className="bad small" role="alert">{props.apiKeyError}</div> : null}
      <label className="field">
        Model
        <select value={settings.model} onChange={(e) => props.setSettings({ ...settings, model: e.target.value as ClaudeModel })}>
          {Object.entries(MODEL_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <label className="field">
        API anahtarı
        <input type="password" placeholder="sk-ant-..." value={keyDraft ?? props.apiKey}
          onChange={(e) => { setKeyDraft(e.target.value.trim()); setKeyMsg(""); }} />
      </label>
      <div className="row start">
        <button className="primary" disabled={keyDraft === null} onClick={saveKey}>Anahtarı kaydet</button>
        <span className="small" role="status">{keyMsg}</span>
      </div>

      <h3>Yedek</h3>
      <div className="row start">
        <button onClick={backup}>İlerlemeyi dışa aktar</button>
        <button onClick={() => fileRef.current?.click()}>Yedekten geri yükle</button>
        <input ref={fileRef} type="file" accept="application/json" hidden
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) pick(f); }} />
        <span className="small" role="status">{backupMsg}</span>
      </div>
      {pending ? (
        <div className="notice" role="alert">
          <div><b>{pending.name}</b> ({pending.cards} kart) mevcut ilerlemenin yerine geçecek. Bu geri alınamaz.</div>
          <div className="row start">
            <button className="primary" onClick={restore}>Geri yükle</button>
            <button onClick={backup}>Önce mevcut ilerlemeyi dışa aktar</button>
            <button onClick={() => setPending(null)}>Vazgeç</button>
          </div>
        </div>
      ) : null}
    </>
  );
}
