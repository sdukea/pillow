// Shortening a long, repetitive run (PILLOW_BRIEF 1.6): passes start where the outer loop's line
// runs. The first pass, the last pass and any pass holding a moment worth seeing (the question)
// play in full; runs of passes in between are skipped as one summarised stretch.
import type { Prepared } from "../../engine/interpreter/viewmodel";

export interface Skip { from: number; to: number; passes: number }

export function planSkips(prepared: Prepared, line: number, keep: number[]): Skip[] {
  const starts = prepared.moments.filter((m) => m.executed?.line === line).map((m) => m.index);
  if (starts.length < 4) return [];
  const end = prepared.moments.length - 1;
  const range = (k: number) => [starts[k], k + 1 < starts.length ? starts[k + 1] - 1 : end] as const;
  const kept = (k: number) => k === 0 || k === starts.length - 1 || keep.some((i) => i >= range(k)[0] && i <= range(k)[1]);
  const skips: Skip[] = [];
  for (let k = 1; k < starts.length - 1; k++) {
    if (kept(k)) continue;
    const [from, to] = range(k);
    const prev = skips.at(-1);
    if (prev && prev.to === from - 1) { prev.to = to; prev.passes++; } else skips.push({ from, to, passes: 1 });
  }
  return skips;
}

export const summaryText = (template: string, s: Skip) => `…${template.replace("{n}", String(s.passes))} (${s.to - s.from + 1} steps)…`;
