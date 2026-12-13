export interface Fix { wrong: string; fix: string }

export type PenSegment =
  | { kind: "text"; text: string }
  | { kind: "fix"; wrong: string; fix: string };

/**
 * Cümleyi kırmızı kalem parçalarına böler. Düzeltmeler cümledeki yerlerine göre sıralanır.
 * Başka bir düzeltmenin içinde kalan düzeltme (ör. kelime sırası düzeltmesinin içindeki artikel)
 * zaten kapsandığı için atlanır. Cümlede hiç bulunamayan düzeltmeler `missing` olarak döner.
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
