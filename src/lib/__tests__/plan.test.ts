import { describe, expect, it } from "vitest";
import { dayPlan, SENTENCE_GOAL } from "../plan";
import type { QueueItem } from "../srs";
import type { Word } from "../../data/vocab";

const w: Word = { id: "w", l: "Haus", lv: "A1", p: "noun", a: "das", tr: ["ev"] };
const item = (dir: "de-tr" | "tr-de", isNew: boolean): QueueItem => ({ word: w, dir, isNew });
const now = new Date("2026-12-12T10:00:00");

describe("dayPlan", () => {
  it("tekrar, yeni kelime ve cümle adımlarını sayar", () => {
    const q = [item("de-tr", false), item("tr-de", true), item("de-tr", true), item("de-tr", true)];
    const [due, fresh, write] = dayPlan(q, [], 10, now);
    expect(due).toMatchObject({ id: "due", remaining: 2, done: false, detail: "1 tekrar · 1 ters kart (yazarak)" });
    expect(fresh).toMatchObject({ id: "new", remaining: 2, done: false });
    expect(write).toMatchObject({ id: "write", remaining: SENTENCE_GOAL, done: false });
  });

  it("biten adımları işaretler; yalnızca bugünkü cümleleri sayar", () => {
    const today = Array.from({ length: SENTENCE_GOAL }, () => now.getTime());
    const yesterday = now.getTime() - 86400000;
    const steps = dayPlan([], [...today, yesterday], 10, now, 0, 1);
    expect(steps.every((s) => s.done)).toBe(true);
    expect(steps[2].detail).toBe(`${SENTENCE_GOAL}/${SENTENCE_GOAL} cümle`);
  });

  it("günlük yeni kelime 0 ise yeni kelime adımı yok", () => {
    expect(dayPlan([], [], 0, now).map((s) => s.id)).toEqual(["due", "write", "game"]);
  });
  it("fiil adımı yalnızca verilince görünür", () => {
    expect(dayPlan([], [], 10, now).some((s) => s.id === "verbs")).toBe(false);
    const v = dayPlan([], [], 10, now, 0, 0, 4).find((s) => s.id === "verbs")!;
    expect(v).toMatchObject({ remaining: 4, done: false, minutes: 3 });
    expect(dayPlan([], [], 10, now, 0, 0, 0, 5).find((s) => s.id === "verbs")).toMatchObject({ done: true, skipped: false });
  });
});
