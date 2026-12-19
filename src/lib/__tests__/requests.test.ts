import { describe, expect, it } from "vitest";
import grammar from "../../data/grammar.json";
import { series } from "../dashboard";
import { WORDS, WORDS_BY_ID } from "../../data/vocab";
import { recentFixes } from "../history";
import { PATTERN_GROUPS } from "../patterns";
import { AUX_VERBS, isIrregular } from "../verbs";
import { germanVoices, slowChunks } from "../voices";

const sub = (at: Date, errors = 1) => ({
  at: at.getTime(), wordId: "x", sentence: "s",
  result: { errors: Array(errors).fill({}) } as never,
});

describe("son düzeltmeler", () => {
  it("yalnızca son 3 takvim günündeki hatalıları, en yeni önce verir", () => {
    const now = new Date(2026, 11, 19, 12);
    const list = [sub(new Date(2026, 11, 16, 23)), sub(new Date(2026, 11, 17, 0, 1)), sub(new Date(2026, 11, 18), 0), sub(now)];
    expect(recentFixes(list, now).map((s) => s.at)).toEqual([list[3].at, list[1].at]);
  });
});

describe("eksik fiil formları", () => {
  it("bütün fiillerde Präteritum, Partizip II ve Perfekt var", () => {
    const missing = WORDS.filter((w) => w.p === "verb" && !(w.v?.pt && w.v.p2 && w.v.pf));
    expect(missing.map((w) => w.l)).toEqual([]);
  });
  it("parantezli zayıf fiil düzensiz sayılmaz", () => {
    expect(isIrregular(WORDS_BY_ID.get("de-01148")!)).toBe(false);
    expect(isIrregular(WORDS_BY_ID.get("de-00804")!)).toBe(true);
  });
});

describe("öbek fiiller", () => {
  it("haben/sein turunda ve desen gruplarında cevabı ele veren öbek yok", () => {
    expect(AUX_VERBS.filter((w) => w.l.includes(" "))).toEqual([]);
    expect(PATTERN_GROUPS.flatMap((g) => g.verbs).filter((w) => w.l.includes(" ")).map((w) => w.l)).toEqual([]);
  });
});

describe("dinle-yaz sesi", () => {
  it("Petra diğer premium seslerden önce gelir", () => {
    const v = (name: string) => ({ name, lang: "de-DE", voiceURI: `com.apple.voice.premium.de-DE.${name}` });
    expect(germanVoices([v("Anna"), v("Petra")])[0].name).toBe("Petra");
  });
  it("yavaş okuma kelimelere bölünür", () => {
    expect(slowChunks("Ich gehe – heute nicht.")).toEqual(["Ich", "gehe", "heute", "nicht."]);
  });
});

describe("gramer soruları", () => {
  it("her soruda dört farklı şık, boşluk ve açıklama var", () => {
    for (const t of grammar.topics) {
      expect(t.questions).toHaveLength(10);
      for (const q of t.questions) {
        expect(new Set(q.options).size).toBe(4);
        expect(q.options.every(Boolean)).toBe(true);
        expect(q.text).toContain("___");
        expect(q.why).toBeTruthy();
      }
    }
  });
});

describe("pano serisi", () => {
  it("eksik günleri 0 ile doldurur, en eskisi önce", () => {
    const s = series({ "2026-12-19": 5 }, 3, new Date(2026, 11, 19));
    expect(s.map((d) => d.value)).toEqual([0, 0, 5]);
    expect(s[0].key).toBe("2026-12-17");
  });
});
