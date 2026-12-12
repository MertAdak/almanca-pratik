import { useCallback, useEffect, useState } from "react";
import { browserKV, dropLegacyApiKey, legacyApiKey, load, loadSettings, save, type Settings } from "./storage";
import { readApiKey, writeApiKey } from "./secret";
import { loadSrs, saveSrs, type SrsState } from "./srs";
import type { SentenceCheck } from "./claude";

export interface Submission {
  at: number;
  wordId: string;
  sentence: string;
  result?: SentenceCheck; // Claude kontrolü yoksa boş
}

const MAX_SUBMISSIONS = 500;

export function useAppState() {
  const [settings, setSettingsState] = useState<Settings>(() => loadSettings(browserKV));
  const [srs, setSrsState] = useState<SrsState>(() => loadSrs(browserKV));
  const [subs, setSubsState] = useState<Submission[]>(() => load(browserKV, "submissions", []));
  const [apiKey, setApiKeyState] = useState("");
  const [apiKeyError, setApiKeyError] = useState<string | null>(null);

  // Açılışta anahtarı güvenli depodan oku; eski sürümden kalan düz metin anahtarı oraya taşı.
  useEffect(() => {
    let live = true;
    (async () => {
      const legacy = legacyApiKey(browserKV);
      if (legacy) {
        await writeApiKey(legacy);
        dropLegacyApiKey(browserKV);
      }
      const k = await readApiKey();
      if (live) setApiKeyState(k);
    })().catch((e) => live && setApiKeyError(`API anahtarı okunamadı: ${e}`));
    return () => { live = false; };
  }, []);

  const setSettings = useCallback((s: Settings) => {
    // Taşıma başarısız olduysa eski anahtar kaybolmasın diye ayarlarda bırakılır.
    const legacy = legacyApiKey(browserKV);
    save(browserKV, "settings", legacy ? { ...s, apiKey: legacy } : s);
    setSettingsState(s);
  }, []);
  /** Hata olursa fırlatır. */
  const setApiKey = useCallback(async (k: string) => {
    await writeApiKey(k);
    setApiKeyState(k);
    setApiKeyError(null);
  }, []);
  const setSrs = useCallback((s: SrsState) => {
    saveSrs(browserKV, s);
    setSrsState(s);
  }, []);
  const addSubmission = useCallback((s: Submission) => {
    setSubsState((prev) => {
      const next = [...prev, s].slice(-MAX_SUBMISSIONS);
      save(browserKV, "submissions", next);
      return next;
    });
  }, []);

  return { settings, setSettings, srs, setSrs, subs, addSubmission, apiKey, setApiKey, apiKeyError };
}

/** Son N gönderimde en sık görülen hata türleri. */
export function topErrors(subs: Submission[], lastN = 50): [string, number][] {
  const counts = new Map<string, number>();
  for (const s of subs.slice(-lastN)) {
    for (const e of s.result?.errors ?? []) counts.set(e.type, (counts.get(e.type) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}
