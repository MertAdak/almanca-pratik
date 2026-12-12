import { useCallback, useState } from "react";
import { browserKV, load, loadSettings, save, type Settings } from "./storage";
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

  const setSettings = useCallback((s: Settings) => {
    save(browserKV, "settings", s);
    setSettingsState(s);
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

  return { settings, setSettings, srs, setSrs, subs, addSubmission };
}

/** Son N gönderimde en sık görülen hata türleri. */
export function topErrors(subs: Submission[], lastN = 50): [string, number][] {
  const counts = new Map<string, number>();
  for (const s of subs.slice(-lastN)) {
    for (const e of s.result?.errors ?? []) counts.set(e.type, (counts.get(e.type) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}
