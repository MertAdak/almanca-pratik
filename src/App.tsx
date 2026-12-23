import { useEffect, useState } from "react";
import "./App.css";
import { Home } from "./components/Home";
import { Review } from "./components/Review";
import { Writing } from "./components/Writing";
import { SettingsView } from "./components/SettingsView";
import { Games } from "./games/Games";
import { Verbs } from "./verbs/Verbs";
import { Grammar } from "./grammar/Grammar";
import { Chat } from "./chat/Chat";
import { Dictionary } from "./dict/Dictionary";
import { UpdateNotice } from "./components/UpdateNotice";
import { UmlautBar } from "./components/UmlautBar";
import { Quiz } from "./quiz/Quiz";
import { Progress } from "./progress/Progress";
import { SideContext, Splitter } from "./components/Side";
import { COVER_VARS, coverVars } from "./lib/covers";
import { resolveTheme } from "./lib/theme";
import { useAppState } from "./lib/store";
import { browserKV, load, save } from "./lib/storage";

/** cards: Fiiller'de form kartları; due / today: Test'te tekrar zamanı gelenler ya da bugünün kelimeleri doğrudan açılır. */
export type StartOpt = "cards" | "due" | "today";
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
    const apply = () => {
      const root = document.documentElement;
      const theme = resolveTheme(app.settings.theme, dark.matches);
      root.dataset.theme = theme;
      const vars = app.settings.cover === "ozel" ? coverVars(app.settings.customCover, theme) : null;
      for (const v of COVER_VARS) vars ? root.style.setProperty(v, vars[v]) : root.style.removeProperty(v);
    };
    apply();
    dark.addEventListener("change", apply);
    return () => dark.removeEventListener("change", apply);
  }, [app.settings.theme, app.settings.cover, app.settings.customCover]);
  // Her sekme açılışında bileşeni sıfırlamak için anahtar
  const [nonce, setNonce] = useState(0);
  const [start, setStart] = useState<StartOpt | undefined>();
  // Açık defterin sağ sayfası; ekranlar <Side> ile doldurur.
  const [side, setSide] = useState<HTMLElement | null>(null);
  const go = (t: Tab, opt?: StartOpt) => {
    // Odak menü düğmesinde kalırsa Boşluk ve Enter kart yerine menüye gider.
    (document.activeElement as HTMLElement | null)?.blur();
    setTab(t);
    setStart(opt);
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
      <SideContext value={side}>
      <main className="sheet" key={nonce}>
        <div className="leaf">
        {tab === "home" && <Home settings={app.settings} setSettings={app.setSettings} srs={app.srs} subs={app.subs} go={go} />}
        {tab === "review" && (
          <Review settings={app.settings} srs={app.srs} setSrs={app.setSrs}
            onDone={() => go("home")} onWrite={() => go("write")} onTest={() => go("quiz", "today")} />
        )}
        {tab === "dict" && <Dictionary srs={app.srs} setSrs={app.setSrs} />}
        {tab === "quiz" && <Quiz srs={app.srs} setSrs={app.setSrs} onCards={() => go("review")} start={start === "cards" ? undefined : start} />}
        {tab === "write" && <Writing settings={app.settings} apiKey={app.apiKey} srs={app.srs} subs={app.subs} addSubmission={app.addSubmission} />}
        {tab === "verbs" && (
          <Verbs settings={app.settings} srs={app.srs} setSrs={app.setSrs} apiKey={app.apiKey} addSubmission={app.addSubmission} start={start === "cards" ? start : undefined} />
        )}
        {tab === "chat" && <Chat settings={app.settings} apiKey={app.apiKey} srs={app.srs} subs={app.subs} addSubmission={app.addSubmission} />}
        {tab === "games" && <Games settings={app.settings} srs={app.srs} setSrs={app.setSrs} />}
        {tab === "grammar" && <Grammar srs={app.srs} setSrs={app.setSrs} subs={app.subs} />}
        {tab === "progress" && <Progress srs={app.srs} subs={app.subs} />}
        {tab === "settings" && (
          <SettingsView settings={app.settings} setSettings={app.setSettings}
            apiKey={app.apiKey} setApiKey={app.setApiKey} apiKeyError={app.apiKeyError} />
        )}
        </div>
        <aside className="side" ref={setSide} aria-label="Yan sayfa" />
        <Splitter />
      </main>
      </SideContext>
      <UmlautBar />
      <UpdateNotice />
    </div>
  );
}
