// Reading a student's LeetCode list (ADR 0027). LeetCode doesn't let other sites read an account,
// and a public profile shows only recent solves, so the student brings the list themselves: the page
// LeetCode shows them while signed in, or any list of problem names or links. No password or cookie
// is ever asked for.

export type Parsed = { ok: true; /** Roadmap problems solved. */ solved: string[]; /** Everything solved, roadmap or not. */ total: number } | { ok: false; message: string };

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
/** "1. Two Sum   Easy  52%" → "Two Sum": numbers, difficulty and rates come along when a table is copied. */
const titleOf = (line: string) => line.split("\t").map((c) => c.trim()).find((c) => /[a-z]/i.test(c))?.replace(/^\s*[-*•✓✔]?\s*\d+\s*[.)]\s*/, "").replace(/\s+(easy|med\.?|medium|hard)\b.*$/i, "") ?? "";

export function parseSolved(text: string, roadmap: { slug: string; title: string }[]): Parsed {
  const t = text.trim();
  if (!t) return { ok: false, message: "Paste your list first." };
  const known = new Set(roadmap.map((p) => p.slug));
  const done = (slugs: Set<string>): Parsed => ({ ok: true, solved: [...slugs].filter((s) => known.has(s)), total: slugs.size });

  if (t.startsWith("{")) {
    let v: { user_name?: unknown; stat_status_pairs?: unknown };
    try { v = JSON.parse(t); } catch { return { ok: false, message: "That list looks cut off. Copy the whole page, or save it and choose the file." }; }
    if (!Array.isArray(v?.stat_status_pairs)) return { ok: false, message: "That isn’t the problem list. Open the link above and copy that page." };
    const slugs = new Set<string>();
    for (const p of v.stat_status_pairs as { status?: unknown; stat?: { question__title_slug?: unknown } }[]) {
      if (p?.status === "ac" && typeof p.stat?.question__title_slug === "string") slugs.add(p.stat.question__title_slug);
    }
    if (!slugs.size) return { ok: false, message: v.user_name ? "No solved problems in that list yet." : "LeetCode didn’t know who you were. Sign in there, reload the page, and copy it again." };
    return done(slugs);
  }

  // Links and names, one per line or copied from a table.
  const slugs = new Set<string>([...t.matchAll(/\/problems\/([a-z0-9-]+)/gi)].map((m) => m[1].toLowerCase()));
  const byTitle = new Map(roadmap.map((p) => [key(p.title), p.slug]));
  for (const line of t.split(/\r?\n/)) {
    const slug = byTitle.get(key(titleOf(line)));
    if (slug) slugs.add(slug);
  }
  if (slugs.size) return done(slugs);
  if (/^(https?:\/\/)?(www\.)?leetcode\.com\/(u\/)?[\w-]+\/?$/i.test(t) || /^@?[\w-]{3,30}$/.test(t)) {
    return { ok: false, message: "A username only shows your latest solves, so Pillow needs the full list from the link above." };
  }
  return { ok: false, message: "No problems found in that. Paste LeetCode’s list, or problem names, one per line." };
}
