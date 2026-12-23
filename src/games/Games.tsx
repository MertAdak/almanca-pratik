import { useState } from "react";
import type { SrsState } from "../lib/srs";
import type { Settings } from "../lib/storage";
import { ArticleRain } from "./ArticleRain";
import { Match } from "./Match";
import { Dictation } from "./Dictation";
import { GapFill, Ordering } from "./Sentences";
import { Side } from "../components/Side";
import { loadGameStats, type GameId } from "./pick";

const GAMES: { id: GameId; title: string; detail: string; best: (n: number) => string }[] = [
  {
    id: "match",
    title: "Eşleştirme",
    detail: "6 Almanca kelimeyi Türkçe anlamlarıyla eşleştir, süreye karşı.",
    best: (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`,
  },
  {
    id: "rain",
    title: "Artikel yağmuru",
    detail: "İsimler düşer, yere değmeden der / die / das seç. ← ↓ → tuşları. Hız giderek artar, 3 can.",
    best: (n) => `${n} doğru`,
  },
  {
    id: "gap",
    title: "Boşluk doldurma",
    detail: "Örnek cümledeki boşluğa uyan kelimeyi 4 şıktan seç.",
    best: (n) => `${n}/10`,
  },
  {
    id: "order",
    title: "Cümle dizme",
    detail: "Karışık kelimelerden cümleyi kur. Fiilin yeri pratiği.",
    best: (n) => `${n}/10`,
  },
  {
    id: "dictation",
    title: "Dinle-yaz",
    detail: "Bilgisayarın Almanca sesi bir kelime ya da kısa cümle okur, duyduğunu yazarsın. ↑ tekrar dinle, ⇧↑ yavaş.",
    best: (n) => `${n}/10`,
  },
];

export function Games(props: { settings: Settings; srs: SrsState; setSrs: (s: SrsState) => void }) {
  const [game, setGame] = useState<GameId | null>(null);
  const back = () => setGame(null);
  if (game === "match") return <Match {...props} onBack={back} />;
  if (game === "rain") return <ArticleRain {...props} onBack={back} />;
  if (game === "gap") return <GapFill {...props} onBack={back} />;
  if (game === "order") return <Ordering {...props} onBack={back} />;
  if (game === "dictation") return <Dictation {...props} onBack={back} />;

  const stats = loadGameStats();
  return (
    <>
      <header className="page-head"><h2>Oyunlar</h2></header>
      <p className="meta">Her tur 2–5 dakika. Yanlış yaptığın kelimeler tekrar kartlarında öne alınır.</p>
      <ol className="plan">
        {GAMES.map((g, i) => (
          <li key={g.id} className="step">
            <span className="n" aria-hidden>{i + 1}</span>
            <span className="t"><b>{g.title}</b><span>{g.detail}</span></span>
            <span className="min" />
            <button className="go" onClick={() => setGame(g.id)}>Oyna</button>
          </li>
        ))}
      </ol>
      <Side>
        <section>
          <h3>En iyi sonuçların</h3>
          <dl className="scores">
            {GAMES.map((g) => <div key={g.id}><dt>{g.title}</dt><dd>{stats.best[g.id] != null ? g.best(stats.best[g.id]!) : <span className="muted">henüz yok</span>}</dd></div>)}
          </dl>
        </section>
      </Side>
    </>
  );
}
