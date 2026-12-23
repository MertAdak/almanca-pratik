import { describe, expect, it } from "vitest";
import { WORDS, type Word } from "../../data/vocab";
import { AUX_VERBS, buildVerbQueue, checkPreterite, presentSentence, checkVerbForms, isIrregular, perfectForms, personsOf, presentForms, preteriteFor, regularPreterite, VERBS, type Person } from "../verbs";
import { cardKey, EMPTY_STATE, grade, Rating } from "../srs";

const byLemma = (l: string) => WORDS.find((w) => w.l === l && w.p === "verb")!;
const now = new Date("2026-12-13T10:00:00");

describe("veri", () => {
  it("eski yazım modernleştirilir", () => {
    expect(byLemma("müssen").v?.pt).toBe("musste");
    expect(byLemma("aufpassen").v?.pt).toBe("passte auf");
    expect(byLemma("heißen").v?.pt).toBe("hieß");
    expect(byLemma("essen").v?.pt).toBe("aß");
    expect(byLemma("wissen").v?.p2).toBe("gewusst");
    expect(byLemma("ausschließen").v?.pt).toBe("schloss aus");
    expect(byLemma("müssen").v?.pr).toBe("muss");
    expect(byLemma("reißen").v?.pt).toBe("riss");
    expect(byLemma("lassen").v?.pt).toBe("ließ");
    expect(byLemma("sitzen").v?.pt).toBe("saß");
    expect(byLemma("wissen").v?.pr).toBe("weiß");
  });
  it("haben/sein turunda yalnızca doğrulanmış fiiller", () => {
    expect(AUX_VERBS.length).toBeGreaterThan(300);
    expect(AUX_VERBS.every((w) => !w.v?.g)).toBe(true);
  });
});

describe("düzensiz fiil tespiti", () => {
  it.each([["spielen", "spielte"], ["arbeiten", "arbeitete"], ["ordnen", "ordnete"], ["wandern", "wanderte"], ["nachholen", "holte"], ["atmen", "atmete"], ["lernen", "lernte"]])(
    "%s düzenli: %s", (l, pt) => {
      expect(regularPreterite(byLemma(l))).toBe(pt);
      expect(isIrregular(byLemma(l))).toBe(false);
    });
  it.each(["gehen", "abfahren", "bringen", "müssen", "kennen", "sein"])("%s düzensiz", (l) => {
    expect(isIrregular(byLemma(l))).toBe(true);
  });
  it("düzensizlerin oranı makul", () => {
    const n = VERBS.filter(isIrregular).length;
    expect(n).toBeGreaterThan(500);
    expect(n).toBeLessThan(800);
  });
});

describe("checkVerbForms", () => {
  const gehen = byLemma("gehen");
  it("zamirli ve zamirsiz doğruyu kabul eder", () => {
    const r = checkVerbForms(gehen, "er ging", "ist gegangen");
    expect(r.pt.ok && r.pf.ok).toBe(true);
    expect(checkVerbForms(gehen, "Ging", "Er ist gegangen").pf.ok).toBe(true);
  });
  it("yardımcı fiil hatasını söyler", () => {
    expect(checkVerbForms(gehen, "ging", "hat gegangen").pf).toMatchObject({ ok: false, hint: "Yardımcı fiil: ist" });
    expect(checkVerbForms(gehen, "ging", "gegangen").pf).toMatchObject({ ok: false, hint: "Yardımcı fiil eksik" });
  });
  it("ayrılan ön ekli fiil", () => {
    expect(checkVerbForms(byLemma("abfahren"), "fuhr ab", "ist abgefahren").pt.ok).toBe(true);
  });
  it("ß yerine ss yazılabilir", () => {
    expect(checkVerbForms(byLemma("essen"), "ass", "hat gegessen").pt.ok).toBe(true);
  });
});

describe("buildVerbQueue", () => {
  const verbs: Word[] = [byLemma("gehen"), byLemma("spielen"), byLemma("bringen")];
  it("anlamı bilinen fiili öne alır ve günlük sınırı uygular", () => {
    const s = grade(EMPTY_STATE, byLemma("bringen").id, "de-tr", Rating.Good, now);
    const q = buildVerbQueue(s, { levels: ["A1", "A2", "B1", "B2", "C1"], irregularOnly: false, newPerDay: 2 }, now, verbs);
    expect(q.map((x) => x.word.l)).toEqual(["bringen", "gehen"]);
  });
  it("sadece düzensizler filtresi", () => {
    const q = buildVerbQueue(EMPTY_STATE, { levels: ["A1", "A2", "B1", "B2", "C1"], irregularOnly: true, newPerDay: 10 }, now, verbs);
    expect(q.map((x) => x.word.l).sort()).toEqual(["bringen", "gehen"]);
  });
  it("yeni fiil kartı günlük sayaca yazılır", () => {
    const s = grade(EMPTY_STATE, byLemma("gehen").id, "verb-forms", Rating.Good, now);
    expect(s.verbIntroduced?.["2026-12-13"]).toBe(1);
    expect(s.cards[cardKey(byLemma("gehen").id, "verb-forms")]).toBeDefined();
    expect(s.newIntroduced["2026-12-13"]).toBeUndefined();
  });
});

describe("kişiye göre Präteritum", () => {
  const all = (l: string) => ([0, 1, 2, 3, 4, 5] as Person[]).map((p) => preteriteFor(byLemma(l), p)[0]);
  it.each([
    ["gehen", ["ging", "gingst", "ging", "gingen", "gingt", "gingen"]],
    ["spielen", ["spielte", "spieltest", "spielte", "spielten", "spieltet", "spielten"]],
    ["finden", ["fand", "fandest", "fand", "fanden", "fandet", "fanden"]],
    ["essen", ["aß", "aßest", "aß", "aßen", "aßt", "aßen"]],
    ["sein", ["war", "warst", "war", "waren", "wart", "waren"]],
    ["werden", ["wurde", "wurdest", "wurde", "wurden", "wurdet", "wurden"]],
    ["müssen", ["musste", "musstest", "musste", "mussten", "musstet", "mussten"]],
    ["abfahren", ["fuhr ab", "fuhrst ab", "fuhr ab", "fuhren ab", "fuhrt ab", "fuhren ab"]],
    ["bitten", ["bat", "batest", "bat", "baten", "batet", "baten"]],
  ])("%s", (l, forms) => {
    expect(all(l)).toEqual(forms);
  });
  it("du fandst da kabul", () => {
    expect(checkPreterite(byLemma("finden"), 1, "du fandst").ok).toBe(true);
    expect(checkPreterite(byLemma("gehen"), 1, "ging").ok).toBe(false);
  });
});

describe("Präsens çekimi", () => {
  it.each([
    ["gehen", ["gehe", "gehst", "geht", "gehen", "geht", "gehen"]],
    ["sein", ["bin", "bist", "ist", "sind", "seid", "sind"]],
    ["haben", ["habe", "hast", "hat", "haben", "habt", "haben"]],
    ["werden", ["werde", "wirst", "wird", "werden", "werdet", "werden"]],
    ["müssen", ["muss", "musst", "muss", "müssen", "müsst", "müssen"]],
    ["wissen", ["weiß", "weißt", "weiß", "wissen", "wisst", "wissen"]],
    ["abfahren", ["fahre ab", "fährst ab", "fährt ab", "fahren ab", "fahrt ab", "fahren ab"]],
    ["halten", ["halte", "hältst", "hält", "halten", "haltet", "halten"]],
    ["lesen", ["lese", "liest", "liest", "lesen", "lest", "lesen"]],
    ["arbeiten", ["arbeite", "arbeitest", "arbeitet", "arbeiten", "arbeitet", "arbeiten"]],
    ["rechnen", ["rechne", "rechnest", "rechnet", "rechnen", "rechnet", "rechnen"]],
    ["sammeln", ["sammle", "sammelst", "sammelt", "sammeln", "sammelt", "sammeln"]],
    ["dabei", ["bin dabei", "bist dabei", "ist dabei", "sind dabei", "seid dabei", "sind dabei"]],
    ["radfahren", ["fahre Rad", "fährst Rad", "fährt Rad", "fahren Rad", "fahrt Rad", "fahren Rad"]],
    ["tun", ["tue", "tust", "tut", "tun", "tut", "tun"]],
    ["wiederherstellen", ["stelle wieder her", "stellst wieder her", "stellt wieder her", "stellen wieder her", "stellt wieder her", "stellen wieder her"]],
    ["ausschließen", ["schließe aus", "schließt aus", "schließt aus", "schließen aus", "schließt aus", "schließen aus"]],
  ])("%s", (l, forms) => expect(presentForms(byLemma(l))).toEqual(forms));
  it("yalnızca 3. kişide kullanılan fiiller", () => {
    expect(personsOf(byLemma("regnen"))).toEqual([2]);
    expect(personsOf(byLemma("geschehen"))).toEqual([2, 5]);
  });
  it("ayrılan ön ek çekimde ayrılır (veri düzeltmeleri)", () => {
    for (const [l, pr, pt] of [["kaputtgehen", "geht kaputt", "ging kaputt"], ["vorbereiten", "bereitet vor", "bereitete vor"], ["vorbeikommen", "kommt vorbei", "kam vorbei"]]) {
      expect(byLemma(l).v).toMatchObject({ pr, pt });
    }
    expect(isIrregular(byLemma("rechnen"))).toBe(false);
  });
});

describe("kişiye göre Perfekt", () => {
  it("yardımcı fiili kişiye göre çeker", () => {
    expect(perfectForms(byLemma("gehen"), 1)).toEqual(["bist gegangen"]);
    expect(perfectForms(byLemma("spielen"), 4)).toEqual(["habt gespielt"]);
  });
  it("çekim ile yardımcı fiil hatasını ayırır", () => {
    expect(checkVerbForms(byLemma("gehen"), "gingst", "du ist gegangen", 1).pf.hint).toBe("Yardımcı fiilin çekimi: bist");
    expect(checkVerbForms(byLemma("gehen"), "gingst", "du hast gegangen", 1).pf.hint).toBe("Yardımcı fiil: bist");
    expect(checkVerbForms(byLemma("gehen"), "gingst", "du bist gegangen", 1)).toMatchObject({ pt: { ok: true }, pf: { ok: true } });
  });
});


describe("presentSentence", () => {
  const mk = (l: string, pr: string, ex: string[]): Word => ({ id: "t", l, lv: "B2", p: "verb", tr: ["x"], v: { pr, pt: "x", p2: "x", pf: "x" }, ex: ex.map((de) => ({ de })) });
  it("Präsens cümleyi seçer, modal ve geçmiş zamanı atlar", () => {
    const w = mk("abgeben", "gibt ab", ["Ich muss den Schlüssel abgeben.", "Er hat ihn abgegeben.", "Sie gibt den Antrag heute ab."]);
    expect(presentSentence(w)).toBe("Sie gibt den Antrag heute ab.");
  });
  it("ayrılan ön ek yoksa atlar", () => {
    expect(presentSentence(mk("abgeben", "gibt ab", ["Er gibt nicht auf."]))).toBeNull();
  });
  it("veride yeterince dönüştürülecek cümle var", () => {
    expect(VERBS.filter((w) => presentSentence(w)).length).toBeGreaterThan(150);
  });
});
