export interface Fix { wrong: string; fix: string }

export type PenSegment =
  | { kind: "text"; text: string }
  | { kind: "fix"; wrong: string; fix: string };

/** Boşluk ve cümle sonu noktalaması sayılmadan aynı metin mi? */
const bare = (s: string) => s.trim().replace(/\s+/g, " ").replace(/\s*[.!?…]+$/, "");

/**
 * Cümle ile düzeltilmiş hâli arasındaki farkı kelime kelime çizer (en uzun ortak alt dizi).
 * Yeri değişen kelime eski yerinde çizilir (fix boş), yeni yerinde yazılır (wrong boş).
 */
export function diffSegments(sentence: string, corrected: string): PenSegment[] {
  const a = bare(sentence).split(" "), b = bare(corrected).split(" ");
  const L = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: PenSegment[] = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    const wrong: string[] = [], fix: string[] = [], same: string[] = [];
    while (i < a.length && j < b.length && a[i] === b[j]) { same.push(a[i]); i++; j++; }
    if (same.length) out.push({ kind: "text", text: `${out.length ? " " : ""}${same.join(" ")}${i < a.length || j < b.length ? " " : ""}` });
    while ((i < a.length || j < b.length) && !(i < a.length && j < b.length && a[i] === b[j])) {
      if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) wrong.push(a[i++]);
      else fix.push(b[j++]);
    }
    if (wrong.length || fix.length) out.push({ kind: "fix", wrong: wrong.join(" "), fix: fix.join(" ") });
  }
  const end = /[.!?…]+$/.exec(sentence.trim())?.[0];
  if (end) out.push({ kind: "text", text: end });
  return out;
}

/**
 * Çizilecek parçalar. Tek tek düzeltmeler uygulanınca `corrected` çıkmıyorsa (çakışan ya da cümlede
 * bulunamayan düzeltme, ör. kelime sırası) fark doğrudan düzeltilmiş cümleden çizilir.
 */
export function penLine(sentence: string, fixes: Fix[], corrected?: string): { segments: PenSegment[]; missing: Fix[] } {
  const own = penSegments(sentence, fixes);
  if (!corrected || bare(corrected) === bare(sentence)) return own;
  const applied = own.segments.map((s) => (s.kind === "text" ? s.text : s.fix)).join("");
  return { segments: bare(applied) === bare(corrected) ? own.segments : diffSegments(sentence, corrected), missing: [] };
}

/**
 * Cümleyi kırmızı kalem parçalarına böler. Düzeltmeler cümledeki yerlerine göre sıralanır.
 * Başka bir düzeltmenin içinde kalan düzeltme (ör. kelime sırası düzeltmesinin içindeki artikel)
 * atlanır; atlanan düzeltme sonucu değiştiriyorsa penLine bunu fark eder. Cümlede hiç bulunamayan düzeltmeler `missing` olarak döner.
 */
export function penSegments(sentence: string, fixes: Fix[]): { segments: PenSegment[]; missing: Fix[] } {
  const located = fixes
    .map((f) => ({ f, i: f.wrong ? sentence.indexOf(f.wrong) : -1 }))
    .sort((a, b) => a.i - b.i || b.f.wrong.length - a.f.wrong.length);
  const missing = located.filter((x) => x.i < 0).map((x) => x.f);

  const ranges: { start: number; end: number; f: Fix }[] = [];
  for (const { f, i } of located) {
    if (i < 0) continue;
    const end = i + f.wrong.length;
    if (ranges.some((r) => i < r.end && end > r.start)) continue; // iç içe ya da çakışan: kapsanmış say
    ranges.push({ start: i, end, f });
  }

  const segments: PenSegment[] = [];
  let pos = 0;
  for (const r of ranges) {
    if (r.start > pos) segments.push({ kind: "text", text: sentence.slice(pos, r.start) });
    segments.push({ kind: "fix", wrong: r.f.wrong, fix: r.f.fix });
    pos = r.end;
  }
  if (pos < sentence.length) segments.push({ kind: "text", text: sentence.slice(pos) });
  return { segments, missing };
}
