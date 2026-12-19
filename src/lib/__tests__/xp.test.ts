import { describe, expect, it } from "vitest";
import { memoryKV } from "../storage";
import { addXp, xpOn, xpWeek } from "../xp";

const now = new Date("2026-12-13T10:00:00");

describe("XP", () => {
  it("günlük toplar, eksiye düşmez", () => {
    const kv = memoryKV();
    addXp(10, kv, now);
    addXp(5, kv, now);
    expect(xpOn(now, kv)).toBe(15);
    addXp(-100, kv, now);
    expect(xpOn(now, kv)).toBe(0);
  });
  it("son 7 gün, en eskisi önce", () => {
    const kv = memoryKV();
    addXp(7, kv, new Date("2026-12-07T09:00:00"));
    addXp(3, kv, now);
    expect(xpWeek(kv, now)).toEqual([7, 0, 0, 0, 0, 0, 3]);
  });
});
