import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { initStore } from "./lib/db";
import { applyMeanings } from "./lib/meanings";

const root = ReactDOM.createRoot(document.getElementById("root") as HTMLElement);

initStore().then(
  () => {
    applyMeanings();
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    );
  },
  // Veritabanı açılamazsa boş ilerlemeyle devam etme: ilk yazma gerçek veriyi ezebilir.
  (e) => root.render(<p style={{ padding: 24 }}>Veritabanı açılamadı: {String(e)}. Uygulamayı kapatıp yeniden aç; ilerleme verin silinmedi.</p>),
);
