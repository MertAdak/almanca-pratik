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
export type CoverId = (typeof COVERS)[number]["id"];
