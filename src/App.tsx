import { useState } from "react";
import "./App.css";
import { Home } from "./components/Home";
import { Review } from "./components/Review";
import { Writing } from "./components/Writing";
import { SettingsView } from "./components/SettingsView";
import { useAppState } from "./lib/store";

type Tab = "home" | "review" | "write" | "settings";
const TABS: [Tab, string][] = [
  ["home", "Ana sayfa"],
  ["review", "Kartlar"],
  ["write", "Cümle yaz"],
  ["settings", "Ayarlar"],
];

export default function App() {
  const app = useAppState();
  const [tab, setTab] = useState<Tab>("home");
  // Her sekme açılışında bileşeni sıfırlamak için anahtar
  const [nonce, setNonce] = useState(0);
  const go = (t: Tab) => { setTab(t); setNonce((n) => n + 1); };

  return (
    <div className="app">
      <nav>
        <h1 className="brand">Almanca Pratik</h1>
        {TABS.map(([t, label]) => (
          <button key={t} className={tab === t ? "active" : ""} aria-current={tab === t ? "page" : undefined} onClick={() => go(t)}>
            {label}
          </button>
        ))}
      </nav>
      <main key={nonce}>
        {tab === "home" && <Home settings={app.settings} setSettings={app.setSettings} srs={app.srs} subs={app.subs} go={go} />}
        {tab === "review" && <Review settings={app.settings} srs={app.srs} setSrs={app.setSrs} onDone={() => go("home")} onWrite={() => go("write")} />}
        {tab === "write" && <Writing settings={app.settings} apiKey={app.apiKey} srs={app.srs} subs={app.subs} addSubmission={app.addSubmission} />}
        {tab === "settings" && (
          <SettingsView settings={app.settings} setSettings={app.setSettings}
            apiKey={app.apiKey} setApiKey={app.setApiKey} apiKeyError={app.apiKeyError} />
        )}
      </main>
    </div>
  );
}
