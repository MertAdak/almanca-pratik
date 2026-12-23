import { describe, expect, it } from "vitest";
import type { Word } from "../../data/vocab";
import { dueWords, hardWords, lastOk, masteryLabel, recordTest, studyDays, testSummary } from "../mastery";
import { EMPTY_STATE, grade, markWeak, Rating, streak, type SrsState } from "../srs";

const words: Word[] = ["a", "b"].map((id) => ({ id, l: id, lv: "B2", p: "other", tr: [id] }));
const on = (d: number, m = 12) => new Date(2026, m - 1, d, 10);
const ids = (ws: Word[]) => ws.map((w) => w.id);
const learn = (id: string, d: number, r: Parameters<typeof grade>[3] = Rating.Good, s: SrsState = EMPTY_STATE) => grade(s, id, "de-tr", r, on(d));

describe("temize çekme", () => {
  it("3 ayrı hatasız günde temize çekilir; aralar açılır, sonra ayda bir sorulur", () => {
    let s = learn("a", 1);
    expect(dueWords(s, on(1), words)).toEqual([]);
    expect(ids(dueWords(s, on(2), words))).toEqual(["a"]);
    s = recordTest(s, "a", true, on(2));
    expect(recordTest(s, "a", true, on(2))).toBe(s); // aynı gün sayılmaz
    expect(s.tests!.a).toMatchObject({ clean: 1, due: "2026-12-05" });
    s = recordTest(s, "a", true, on(5));
    expect(s.tests!.a).toMatchObject({ clean: 2, due: "2026-12-12" });
    expect(masteryLabel(s, "a")).toBe("2/3");
    s = recordTest(s, "a", true, on(12));
    expect(masteryLabel(s, "a")).toBe("temize çekildi");
    expect(s.tests!.a.due).toBe("2027-01-11");
    expect(studyDays(s, words)[0].open).toEqual([]);
    expect(recordTest(s, "a", true, on(20)).tests!.a.due).toBe("2027-01-11"); // erken kontrol uzatmaz
    expect(recordTest(s, "a", true, new Date(2027, 0, 11, 10)).tests!.a.gap).toBe(60);
  });

  it("hata sayacı sıfırlar, zorlanılanlara ekler; temize çekilince çıkar", () => {
    let s = recordTest(learn("a", 1), "a", true, on(2));
    s = recordTest(s, "a", false, on(5));
    expect(s.tests!.a).toMatchObject({ clean: 0, hard: true, due: "2026-12-06" });
    // Hatadan sonra aynı gün düzeltmek sayılmaz; yalnızca son çözüş hatasız görünür.
    const fixed = recordTest(s, "a", true, on(5));
    expect(fixed.tests!.a).toEqual({ ...s.tests!.a, ok: true });
    expect(fixed.reviewsByDay).toBe(s.reviewsByDay);
    for (const d of [6, 9]) s = recordTest(s, "a", true, on(d));
    expect(ids(hardWords(s, words))).toEqual(["a"]);
    s = recordTest(s, "a", true, on(16));
    expect(hardWords(s, words)).toEqual([]);
  });

  it("özet son çözüşü gösterir: çözülmedi, hatalı kaldı, tekrarda hatasız", () => {
    let s = learn("b", 1, Rating.Good, learn("a", 1));
    expect(testSummary(s, words)).toEqual({ total: 2, solved: 0, wrong: 0 });
    s = recordTest(recordTest(s, "a", false, on(2)), "b", true, on(2));
    expect(testSummary(s, words)).toEqual({ total: 2, solved: 2, wrong: 1, last: "2026-12-02" });
    s = recordTest(s, "a", true, on(2));
    expect(testSummary(s, words).wrong).toBe(0);
    s = recordTest(s, "a", false, on(2)); // yeniden hata yapılırsa yine görünür
    expect(testSummary(s, words).wrong).toBe(1);
  });

  it("ok alanı olmayan eski kayıtta sonuç sayaçtan türetilir", () => {
    const old = { first: "2026-12-01", hard: true, due: "2026-12-03", gap: 1 };
    expect(lastOk({ ...old, clean: 0 })).toBeUndefined();
    expect(lastOk({ ...old, clean: 0, last: "2026-12-02" })).toBe(false);
    expect(lastOk({ ...old, clean: 1, last: "2026-12-02" })).toBe(true);
  });

  it("öğrenildiği gün bilinen kelime ertesi gün yine sorulur", () => {
    expect(recordTest(learn("a", 1), "a", true, on(1)).tests!.a).toMatchObject({ clean: 1, due: "2026-12-02" });
  });

  it("kartta zorlanılan işaretlenir, kolay olan 3 gün sonra sorulur", () => {
    const s = learn("b", 1, Rating.Easy, learn("a", 1, Rating.Hard));
    expect(ids(hardWords(s, words))).toEqual(["a"]);
    expect(ids(dueWords(s, on(2), words))).toEqual(["a"]);
    expect(ids(dueWords(s, on(4), words))).toEqual(["a", "b"]);
  });

  it("günlere ayırır, en yeni gün önce", () => {
    const s = learn("b", 2, Rating.Again, learn("a", 1));
    expect(studyDays(s, words).map((d) => [d.day, ids(d.words), d.hard])).toEqual([["2026-12-02", ["b"], 1], ["2026-12-01", ["a"], 0]]);
  });

  it("test kaydı olmayan eski kart 0/3'ten başlar, kartı korunur", () => {
    const { tests: _t, ...old } = learn("a", 1);
    expect(masteryLabel(old, "a")).toBe("0/3");
    expect(ids(dueWords(old, on(3), words))).toEqual(["a"]);
    const s = recordTest(old, "a", true, on(3));
    expect(s.cards).toBe(old.cards);
    expect(s.tests!.a).toMatchObject({ first: "2026-12-01", clean: 1 });
    expect(recordTest(s, "b", true, on(3))).toBe(s);
  });

  it("oyundaki hata sayacı sıfırlamaz; test seriye sayılır", () => {
    let s = recordTest(learn("a", 1), "a", true, on(2));
    expect(streak(s, on(2))).toBe(2);
    s = markWeak(s, "a", on(3));
    expect(s.tests!.a).toMatchObject({ clean: 1, hard: true, due: "2026-12-03" });
  });
});
