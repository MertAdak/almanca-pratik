import { useEffect, useState } from "react";
import { checkUpdate, startUpdate } from "../lib/update";
import { TERMINAL } from "../lib/platform";

/** Açılışta yeni sürüm varsa köşede sorar. "Hayır" bir sonraki açılışa kadar gizler. */
export function UpdateNotice() {
  const [version, setVersion] = useState<string | null>(null);
  const [status, setStatus] = useState<"ask" | "started" | { error: string }>("ask");
  useEffect(() => {
    let live = true;
    checkUpdate().then((v) => live && setVersion(v));
    return () => { live = false; };
  }, []);
  if (!version) return null;

  async function update() {
    setStatus("started");
    try {
      await startUpdate();
    } catch (e) {
      setStatus({ error: String(e) });
    }
  }

  const close = () => setVersion(null);
  return (
    <aside className="update" role="status" aria-label="Güncelleme">
      {status === "ask" ? (
        <>
          <b>Yeni sürüm çıktı: {version}</b>
          <p className="small">Güncellemek ister misin? Birkaç dakika sürer, sonunda uygulama kapanıp yeniden açılır. İlerlemen silinmez.</p>
          <div className="row start"><button className="primary" onClick={update}>Evet</button><button onClick={close}>Hayır</button></div>
        </>
      ) : status === "started" ? (
        <>
          <b>Güncelleme başladı</b>
          <p className="small">{TERMINAL} penceresinden izleyebilirsin. Hazır olunca uygulama kendiliğinden yeniden açılır.</p>
          <div className="row start"><button onClick={close}>Tamam</button></div>
        </>
      ) : (
        <>
          <b>Güncelleme başlatılamadı</b>
          <p className="small">{status.error}</p>
          <div className="row start"><button onClick={update}>Yeniden dene</button><button onClick={close}>Kapat</button></div>
        </>
      )}
    </aside>
  );
}
