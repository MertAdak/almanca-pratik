import { useEffect, useState } from "react";

const CHARS = ["ä", "ö", "ü", "ß", "Ä", "Ö", "Ü"];

function germanField(): HTMLInputElement | HTMLTextAreaElement | null {
  const el = document.activeElement;
  return (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) && el.lang === "de" ? el : null;
}

/** Almanca yazılan bir alan odaktayken (lang="de") altta çıkan harf tuşları. */
export function UmlautBar() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const update = () => setShow(!!germanField());
    // focusout anında activeElement henüz değişmemiştir.
    const later = () => setTimeout(update, 0);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", later);
    // Odaktaki alan ekrandan kaldırılınca focusout gelmeyebilir.
    const mo = new MutationObserver(update);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", later);
      mo.disconnect();
    };
  }, []);

  function insert(c: string) {
    const el = germanField();
    if (!el) return;
    el.setRangeText(c, el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length, "end");
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }

  if (!show) return null;
  return (
    <div className="umlauts" role="group" aria-label="Almanca harfler">
      {/* preventDefault: tıklama odağı yazı alanından almasın. */}
      {CHARS.map((c) => <button key={c} type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => insert(c)}>{c}</button>)}
    </div>
  );
}
