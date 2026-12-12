import { useState } from "react";
import { MODEL_LABELS } from "../lib/claude";
import { browserKV, exportAll, save, type ClaudeModel, type Settings } from "../lib/storage";

export function SettingsView(props: { settings: Settings; setSettings: (s: Settings) => void }) {
  const [s, setS] = useState(props.settings);
  const [msg, setMsg] = useState("");

  function persist() {
    props.setSettings(s);
    setMsg("Kaydedildi.");
  }

  function backup() {
    const blob = new Blob([exportAll(browserKV, ["settings", "srs", "submissions"])], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `almanca-pratik-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  }

  async function restore(file: File) {
    try {
      const data = JSON.parse(await file.text());
      for (const k of ["settings", "srs", "submissions"]) if (data[k]) save(browserKV, k, data[k]);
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
        ücretlendirilir. Anahtar yalnızca bu bilgisayarda saklanır ve sadece Anthropic'e gönderilir.
      </p>
      <label className="field">
        API anahtarı
        <input type="password" placeholder="sk-ant-..." value={s.apiKey}
          onChange={(e) => setS({ ...s, apiKey: e.target.value.trim() })} />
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
