import { describe, expect, it } from "vitest";
import { contrast, coverVars, parseHex } from "../covers";

describe("özel kenar çubuğu rengi", () => {
  it("renk kodunu okur, geçersizi reddeder", () => {
    expect(parseHex(" 0A7F8B")).toBe("#0a7f8b");
    expect(parseHex("#ff00aa")).toBe("#ff00aa");
    for (const bad of ["", "#fff", "#12345g", "kırmızı"]) expect(parseHex(bad)).toBeNull();
  });

  it("açık temada seçilen rengi aynen kullanır", () => {
    expect(coverVars("#ffd1e8", "light")["--cover"]).toBe("#ffd1e8");
  });

  it("her renkte yazılar okunur kalır", () => {
    const steps = ["00", "33", "66", "99", "cc", "ff"];
    for (const r of steps) for (const g of steps) for (const b of steps) {
      const hex = `#${r}${g}${b}`;
      for (const theme of ["light", "dark"] as const) {
        const v = coverVars(hex, theme);
        const page = theme === "light" ? "#ffffff" : "#121c33";
        expect(contrast(v["--cover"], v["--cover-ink"]), `${hex} ${theme}`).toBeGreaterThan(4.4);
        expect(contrast(v["--cover-deep"], page), `${hex} ${theme}`).toBeGreaterThan(4.5);
      }
    }
  });
});
