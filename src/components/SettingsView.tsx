import { useRef, useState } from "react";
import { COVERS, parseHex } from "../lib/covers";
import { THEMES } from "../lib/theme";
import { MODEL_LABELS, MODEL_LABELS_PRO } from "../lib/claude";
import { claudeCodeStatus, INSTALL_COMMAND } from "../lib/claudeCode";
import { isWindows, KEY_STORE, TERMINAL, VOICE_INSTALL, VOICE_UPGRADE } from "../lib/platform";
import { browserKV, exportAll, importAll, type ClaudeModel, type Settings } from "../lib/storage";
import { Side } from "./Side";
import { speak } from "../lib/speech";
import { useGermanVoices } from "../lib/useVoices";
import { flush } from "../lib/db";

/** Seslendirme sesi: kartlar, örnek cümleler, test ve Dinle-yaz aynı seçimi kullanır. */
function VoicePicker() {
  const { voice, voices, chosen, choose } = useGermanVoices();
  const sample = () => speak("Guten Tag! Schön, dass du heute Deutsch lernst.");
  const lost = !!chosen && !!voice && voice.voiceURI !== chosen;
  return (
    <section>
      <h3>Seslendirme</h3>
      {voice === undefined ? <p className="muted">Sesler yükleniyor…</p> : voice === null ? (
        <p className="small muted">Bu bilgisayarda Almanca ses bulunamadı. {VOICE_INSTALL} Sonra uygulamayı yeniden aç.</p>
      ) : (
        <>
          <label className="field">
            Almanca ses
            <select value={lost ? "" : chosen} onChange={(e) => { choose(e.target.value); sample(); }}>
              <option value="">Otomatik (en doğal ses)</option>
              {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
            </select>
          </label>
          <button onClick={sample}>Sesi dinle</button>
          {lost ? <p className="small" role="status">Seçtiğin ses bu bilgisayarda bulunamadı, şimdilik {voice.name} okuyor.</p> : null}
          <p className="small muted" style={{ marginTop: 10 }}>Yeni ses eklemek için: {VOICE_UPGRADE} Sonra uygulamayı yeniden aç.</p>
        </>
      )}
    </section>
  );
}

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
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [keyMsg, setKeyMsg] = useState("");
  const [ccMsg, setCcMsg] = useState("");
  const pro = settings.checker === "claude-code";
  const [backupMsg, setBackupMsg] = useState("");
  const [pending, setPending] = useState<PendingRestore | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function saveKey() {
    try {
      await props.setApiKey(keyDraft ?? "");
      setKeyMsg(keyDraft ? "Anahtar kaydedildi." : "Anahtar silindi.");
      setKeyDraft(null);
    } catch {
      setKeyMsg(`Anahtar kaydedilemedi (${KEY_STORE}).${isWindows ? "" : " macOS izin sorduysa izin ver."} Tekrar dene.`);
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
    await flush();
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

      <h3>Cümle kontrolü</h3>
      <div className="choice" role="radiogroup" aria-label="Cümle kontrolü yolu">
        <label>
          <input type="radio" name="checker" checked={pro} onChange={() => props.setSettings({ ...settings, checker: "claude-code" })} />
          <span><b>Claude Pro üyeliğim</b><span className="small muted">Bu bilgisayarda kurulu Claude Code ile; ek ücret yok, Pro sınırından yer.</span></span>
        </label>
        <label>
          <input type="radio" name="checker" checked={!pro} onChange={() => props.setSettings({ ...settings, checker: "api" })} />
          <span><b>API anahtarı</b><span className="small muted">Anthropic API; cümle başına ücretlendirilir.</span></span>
        </label>
      </div>
      <label className="field">
        Model
        <select value={settings.model} onChange={(e) => props.setSettings({ ...settings, model: e.target.value as ClaudeModel })}>
          {Object.entries(pro ? MODEL_LABELS_PRO : MODEL_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      {pro ? (
        <>
          <p className="small muted">
            Bir kez kurulum: {TERMINAL}'de <code>{INSTALL_COMMAND}</code> çalıştır, sonra <code>claude</code> yazıp Pro
            hesabınla giriş yap. Uygulama giriş bilgilerine dokunmaz; Claude Code kendi oturumunu kullanır.
          </p>
          <div className="row start">
            <button onClick={async () => { setCcMsg("Kontrol ediliyor…"); const s = await claudeCodeStatus(); setCcMsg(s.text); }}>
              Claude Code'u kontrol et
            </button>
            <span className="small" role="status">{ccMsg}</span>
          </div>
        </>
      ) : (
        <>
      <p className="small muted">
        API, claude.ai aboneliğinden ayrı ve kullandıkça ücretlendirilir. Anahtar bu bilgisayarda
        güvenli depoda ({KEY_STORE}) saklanır, yedeğe yazılmaz ve sadece Anthropic'e gönderilir.
      </p>
      {props.apiKeyError ? <div className="bad small" role="alert">{props.apiKeyError}</div> : null}
      <label className="field">
        API anahtarı
        <input type="password" placeholder="sk-ant-..." value={keyDraft ?? props.apiKey}
          onChange={(e) => { setKeyDraft(e.target.value.trim()); setKeyMsg(""); }} />
      </label>
      <div className="row start">
        <button className="primary" disabled={keyDraft === null} onClick={saveKey}>Anahtarı kaydet</button>
        <span className="small" role="status">{keyMsg}</span>
      </div>
        </>
      )}

      <Side>
        <section>
      <h3>Görünüm</h3>
      <div className="swatches" role="group" aria-label="Tema" style={{ marginBottom: 8 }}>
        {THEMES.map((t) => (
          <button key={t.id} aria-pressed={settings.theme === t.id} onClick={() => props.setSettings({ ...settings, theme: t.id })}>{t.label}</button>
        ))}
      </div>
      <div className="swatches" role="group" aria-label="Kenar çubuğu rengi">
        {COVERS.map((c) => (
          <button key={c.id} aria-pressed={settings.cover === c.id} onClick={() => props.setSettings({ ...settings, cover: c.id })}>
            <i style={{ background: c.swatch }} aria-hidden />{c.label}
          </button>
        ))}
        <button aria-pressed={settings.cover === "ozel"} onClick={() => props.setSettings({ ...settings, cover: "ozel" })}>
          <i style={{ background: settings.customCover }} aria-hidden />Kendi rengim
        </button>
      </div>
      {settings.cover === "ozel" ? (
        <div className="row start custom-cover">
          <input type="color" aria-label="Renk seç" value={settings.customCover}
            onChange={(e) => { setHexDraft(null); props.setSettings({ ...settings, customCover: e.target.value }); }} />
          <input type="text" aria-label="Renk kodu" spellCheck={false} maxLength={7} value={hexDraft ?? settings.customCover}
            onChange={(e) => {
              setHexDraft(e.target.value);
              const hex = parseHex(e.target.value);
              if (hex) props.setSettings({ ...settings, customCover: hex });
            }}
            onBlur={() => setHexDraft(null)} />
          <span className="small muted">Kutuya tıklayıp renk seç ya da kodunu yaz. Yazı rengi okunur kalsın diye kendiliğinden ayarlanır.</span>
        </div>
      ) : null}
        </section>
        <VoicePicker />
        <section>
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
        </section>
      </Side>
    </>
  );
}
