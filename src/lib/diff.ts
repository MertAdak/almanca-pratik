/** Karşılaştırma için: küçük harf, noktalama yok, ae/oe/ue → ä/ö/ü, ß ↔ ss eşit. */
export function normToken(t: string): string {
  return t.toLowerCase().replace(/[.,!?;:"„“”'()–-]/g, "").replace(/ß/g, "ss")
    .replace(/ae/g, "ä").replace(/oe/g, "ö").replace(/ue/g, "ü");
}

const tokens = (s: string) => s.trim().split(/\s+/).filter((t) => normToken(t));

export type DiffPart = { kind: "ok"; text: string } | { kind: "wrong"; typed: string; expected: string } | { kind: "missing"; expected: string } | { kind: "extra"; typed: string };

/**
 * Yazılanı doğru metinle kelime kelime karşılaştırır (en uzun ortak alt dizi).
 * Yan yana kalan bir eksik + bir fazla kelime "yanlış yazılmış" olarak birleştirilir.
 */
export function wordDiff(typed: string, expected: string): { parts: DiffPart[]; ok: boolean } {
  const a = tokens(typed), b = tokens(expected);
  const na = a.map(normToken), nb = b.map(normToken);
  const L = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      L[i][j] = na[i] === nb[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const raw: DiffPart[] = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && na[i] === nb[j]) { raw.push({ kind: "ok", text: b[j] }); i++; j++; }
    // Eşleşme kaybettirmiyorsa iki kelimeyi yerinde "yanlış yazılmış" say (das ↔ die).
    else if (i < a.length && j < b.length && L[i + 1][j + 1] === L[i][j]) { raw.push({ kind: "wrong", typed: a[i], expected: b[j] }); i++; j++; }
    else if (j < b.length && (i >= a.length || L[i][j + 1] >= L[i + 1][j])) { raw.push({ kind: "missing", expected: b[j] }); j++; }
    else { raw.push({ kind: "extra", typed: a[i] }); i++; }
  }
  const parts: DiffPart[] = [];
  for (let k = 0; k < raw.length; k++) {
    const p = raw[k], q = raw[k + 1];
    if (p.kind === "extra" && q?.kind === "missing") { parts.push({ kind: "wrong", typed: p.typed, expected: q.expected }); k++; }
    else if (p.kind === "missing" && q?.kind === "extra") { parts.push({ kind: "wrong", typed: q.typed, expected: p.expected }); k++; }
    else parts.push(p);
  }
  return { parts, ok: parts.every((p) => p.kind === "ok") };
}
