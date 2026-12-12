import { useState } from "react";
import { MODEL_LABELS } from "../lib/claude";
import { browserKV, exportAll, importAll, type ClaudeModel, type Settings } from "../lib/storage";

export function SettingsView(props: {
  settings: Settings;
  setSettings: (s: Settings) => void;
  apiKey: string;
  setApiKey: (k: string) => Promise<void>;
  apiKeyError: string | null;
}) {
  const [s, setS] = useState(props.settings);
  // null: alana dokunulmadı. Anahtar açılışta geç yüklenebilir; dokunulmadıysa kayıtlı anahtar korunur.
  const [keyDraft, setKeyDraft] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  async function persist() {
    props.setSettings(s);
    try {
      if (keyDraft !== null) await props.setApiKey(keyDraft);
      setKeyDraft(null);
      setMsg("Kaydedildi.");
    } catch (e) {
      setMsg(`Ayarlar kaydedildi ama API anahtarı kaydedilemedi: ${e}`);
    }
  }

  function backup() {
    const blob = new Blob([exportAll(browserKV)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `almanca-pratik-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  }

  async function restore(file: File) {
    try {
      const backupKey = importAll(browserKV, await file.text());
      // Eski yedekteki anahtar yalnızca bu bilgisayarda anahtar yoksa kullanılır.
      if (backupKey && !props.apiKey) await props.setApiKey(backupKey).catch(() => {});
      location.reload();
    } catch {
      setMsg("Yedek dosyası okunamadı.");
    }
  }

  return (
    <div className="panel">
      <h2>Ayarlar</h2>
      <label className="field">
        Günlük yeni kelime sayısı
        <input type="number" min={0} max={100} value={s.newPerDay}
          onChange={(e) => setS({ ...s, newPerDay: Math.max(0, Number(e.target.value) || 0) })} />
      </label>

      <h3>Claude (isteğe bağlı)</h3>
      <p className="small muted">
        Cümle kontrolü için bir Anthropic API anahtarı gerekir. API, claude.ai aboneliğinden ayrı ve kullandıkça
        ücretlendirilir. Anahtar bu bilgisayarın Anahtar Zinciri'nde saklanır, yedeğe yazılmaz ve sadece
        Anthropic'e gönderilir.
      </p>
      {props.apiKeyError ? <div className="bad small">{props.apiKeyError}</div> : null}
      <label className="field">
        API anahtarı
        <input type="password" placeholder="sk-ant-..." value={keyDraft ?? props.apiKey}
          onChange={(e) => setKeyDraft(e.target.value.trim())} />
      </label>
      <label className="field">
        Model
        <select value={s.model} onChange={(e) => setS({ ...s, model: e.target.value as ClaudeModel })}>
          {Object.entries(MODEL_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <div className="row">
        <button className="primary" onClick={persist}>Kaydet</button>
        <span className="small">{msg}</span>
      </div>

      <h3>Yedek</h3>
      <div className="row">
        <button onClick={backup}>İlerlemeyi dışa aktar</button>
        <label className="button">
          Yedekten geri yükle
          <input type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
        </label>
      </div>
    </div>
  );
}
