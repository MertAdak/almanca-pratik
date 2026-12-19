export const THEMES = [
  { id: "system", label: "Sistem" },
  { id: "light", label: "Açık" },
  { id: "dark", label: "Koyu" },
] as const;
export type ThemeId = (typeof THEMES)[number]["id"];

export const resolveTheme = (theme: ThemeId, systemDark: boolean): "light" | "dark" =>
  theme === "system" ? (systemDark ? "dark" : "light") : theme;
