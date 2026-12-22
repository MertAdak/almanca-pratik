import { useEffect, useState } from "react";
import "./App.css";
import { Home } from "./components/Home";
import { Review, type ReviewMode } from "./components/Review";
import { Writing } from "./components/Writing";
import { SettingsView } from "./components/SettingsView";
import { Games } from "./games/Games";
import { Verbs } from "./verbs/Verbs";
import { Grammar } from "./grammar/Grammar";
import { Chat } from "./chat/Chat";
import { Dictionary } from "./dict/Dictionary";
import { UmlautBar } from "./components/UmlautBar";
import { Quiz } from "./quiz/Quiz";
import { Progress } from "./progress/Progress";
import { resolveTheme } from "./lib/theme";
import { useAppState } from "./lib/store";
import { browserKV, load, save } from "./lib/storage";

export type Tab = "home" | "dict" | "review" | "quiz" | "verbs" | "write" | "chat" | "games" | "grammar" | "progress" | "settings";
/** Kenar çubuğu bölümleri; başlıksız olanlar en üstte ve en altta. */
const SECTIONS: { title?: string; tabs: [Tab, string][] }[] = [
  { tabs: [["home", "Bugün"]] },
  { title: "Kelime", tabs: [["review", "Kartlar"], ["quiz", "Test"], ["games", "Oyunlar"], ["dict", "Sözlük"]] },
  { title: "Dilbilgisi", tabs: [["grammar", "Gramer"], ["verbs", "Fiiller"]] },
  { title: "Yazma ve konuşma", tabs: [["write", "Cümle yaz"], ["chat", "Konuşma"]] },
  { title: "Takip", tabs: [["progress", "İlerleme"], ["settings", "Ayarlar"]] },
];

export default function App() {
  const app = useAppState();
  const [tab, setTab] = useState<Tab>("home");
  // Kapatılan kenar çubuğu bölümleri hatırlanır; ilk açılışta hepsi açık.
  const [closed, setClosed] = useState<string[]>(() => load(browserKV, "closedSections", []));
  const toggle = (title: string) => {
    const next = closed.includes(title) ? closed.filter((t) => t !== title) : [...closed, title];
    save(browserKV, "closedSections", next);
    setClosed(next);
  };
  useEffect(() => { document.documentElement.dataset.cover = app.settings.cover; }, [app.settings.cover]);
  useEffect(() => {
    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => { document.documentElement.dataset.theme = resolveTheme(app.settings.theme, dark.matches); };
    apply();
    dark.addEventListener("change", apply);
    return () => dark.removeEventListener("change", apply);
  }, [app.settings.theme]);
  const [mode, setMode] = useState<ReviewMode>("all");
  // Her sekme açılışında bileşeni sıfırlamak için anahtar
  const [nonce, setNonce] = useState(0);
  // opt: Kartlar için hangi kartlar (ReviewMode), Fiiller için "cards" doğrudan form kartlarını açar.
  const [verbStart, setVerbStart] = useState<"cards" | undefined>();
  const go = (t: Tab, opt: ReviewMode | "cards" = "all") => {
    setTab(t);
    setMode(opt === "cards" ? "all" : opt);
    setVerbStart(opt === "cards" ? "cards" : undefined);
    setNonce((n) => n + 1);
  };

  return (
    <div className="app">
      <nav className="rail" aria-label="Bölümler">
        <h1 className="brand">Almanca Pratik<small>TELC C1 yolunda</small></h1>
        {SECTIONS.map(({ title, tabs }) => (
          <div className="group" key={title ?? tabs[0][0]} role="group" aria-label={title}>
            {title ? (
              <button className="section" aria-expanded={!closed.includes(title)} onClick={() => toggle(title)}>{title}</button>
            ) : null}
            {/* Kapalı bölümde de açık olan sekme görünür kalır. */}
            {tabs.filter(([t]) => !title || !closed.includes(title) || t === tab).map(([t, label]) => (
              <button key={t} className={tab === t ? "active" : ""} aria-current={tab === t ? "page" : undefined} onClick={() => go(t)}>
                {label}
              </button>
            ))}
          </div>
        ))}
        <div className="foot">{app.settings.levels.join(" · ")} seçili<br />Günde {app.settings.newPerDay} yeni kelime</div>
      </nav>
      <main className="sheet" key={nonce}>
        {tab === "home" && <Home settings={app.settings} setSettings={app.setSettings} srs={app.srs} subs={app.subs} go={go} />}
        {tab === "review" && (
          <Review settings={app.settings} srs={app.srs} setSrs={app.setSrs} mode={mode}
            onDone={() => go("home")} onWrite={() => go("write")} />
        )}
        {tab === "dict" && <Dictionary srs={app.srs} setSrs={app.setSrs} />}
        {tab === "quiz" && <Quiz srs={app.srs} setSrs={app.setSrs} onCards={() => go("review")} />}
        {tab === "write" && <Writing settings={app.settings} apiKey={app.apiKey} srs={app.srs} subs={app.subs} addSubmission={app.addSubmission} />}
        {tab === "verbs" && (
          <Verbs settings={app.settings} srs={app.srs} setSrs={app.setSrs} apiKey={app.apiKey} addSubmission={app.addSubmission} start={verbStart} />
        )}
        {tab === "chat" && <Chat settings={app.settings} apiKey={app.apiKey} srs={app.srs} addSubmission={app.addSubmission} />}
        {tab === "games" && <Games settings={app.settings} srs={app.srs} setSrs={app.setSrs} />}
        {tab === "grammar" && <Grammar srs={app.srs} setSrs={app.setSrs} subs={app.subs} />}
        {tab === "progress" && <Progress srs={app.srs} subs={app.subs} />}
        {tab === "settings" && (
          <SettingsView settings={app.settings} setSettings={app.setSettings}
            apiKey={app.apiKey} setApiKey={app.setApiKey} apiKeyError={app.apiKeyError} />
        )}
      </main>
      <UmlautBar />
    </div>
  );
}
