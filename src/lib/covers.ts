/** Kenar çubuğu (kaplık) renkleri; renk değerleri App.css'te :root[data-cover] altında. */
export const COVERS = [
  { id: "turkuaz", label: "Turkuaz", swatch: "#0a7f8b" },
  { id: "lacivert", label: "Lacivert", swatch: "#2f4b9a" },
  { id: "mor", label: "Mor", swatch: "#6a46a8" },
  { id: "yesil", label: "Yeşil", swatch: "#2f7a46" },
  { id: "bordo", label: "Bordo", swatch: "#a23b55" },
  { id: "turuncu", label: "Turuncu", swatch: "#a85214" },
  { id: "grafit", label: "Grafit", swatch: "#4a5260" },
] as const;
/** "ozel": kullanıcının seçtiği renk (settings.customCover); tonları coverVars hesaplar. */
export type CoverId = (typeof COVERS)[number]["id"] | "ozel";

type Rgb = [number, number, number];
const toRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const toHex = (c: Rgb) => "#" + c.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
const mix = (a: Rgb, b: Rgb, t: number) => a.map((x, i) => x + (b[i] - x) * t) as Rgb;

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((x) => (x / 255 <= 0.04045 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** WCAG karşıtlık oranı. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** "#0A7F8B" ya da "0a7f8b" → "#0a7f8b"; geçersizse null. */
export function parseHex(s: string): string | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(s.trim());
  return m ? "#" + m[1].toLowerCase() : null;
}

/** Rengi, koşul sağlanana kadar adım adım siyaha ya da beyaza yaklaştırır. */
function shade(hex: string, toward: Rgb, ok: (c: string) => boolean): string {
  for (let i = 0; i <= 20; i++) {
    const c = toHex(mix(toRgb(hex), toward, i / 20));
    if (ok(c)) return c;
  }
  return toHex(toward);
}

export const COVER_VARS = ["--cover", "--cover-ink", "--cover-deep", "--focus"] as const;
const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];

/** Seçilen renkten okunur tonlar: açık temada renk aynen kullanılır, koyu temada koyulaştırılır. */
export function coverVars(hex: string, theme: "light" | "dark"): Record<(typeof COVER_VARS)[number], string> {
  if (theme === "dark") {
    const ink = "#e6ebf5";
    return {
      "--cover": shade(hex, BLACK, (c) => contrast(c, ink) >= 9),
      "--cover-ink": ink,
      "--cover-deep": shade(hex, WHITE, (c) => contrast(c, "#121c33") >= 7),
      "--focus": ink,
    };
  }
  const deep = shade(hex, BLACK, (c) => contrast(c, "#ffffff") >= 5.5);
  const dark = "#05070f";
  return { "--cover": hex, "--cover-ink": contrast(hex, "#ffffff") >= 4.5 || contrast(hex, "#ffffff") >= contrast(hex, dark) ? "#ffffff" : dark, "--cover-deep": deep, "--focus": deep };
}
