// Which slides were seen, kept in this browser only, for the drop-off measure on /stats. It's not
// evidence of understanding, so it lives apart from the evidence log.
const KEY = "pillow.activity";
const MAX = 3000;

export interface SlideView { at: number; problem: string; slide: string; index: number; of: number }

export function loadActivity(): SlideView[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => x && typeof x.at === "number" && typeof x.problem === "string" && typeof x.index === "number") : [];
  } catch {
    return [];
  }
}

export function recordSlide(view: Omit<SlideView, "at">) {
  try {
    const all = [...loadActivity(), { ...view, at: Date.now() }];
    localStorage.setItem(KEY, JSON.stringify(all.slice(-MAX)));
  } catch { /* a measure, not a feature */ }
}
