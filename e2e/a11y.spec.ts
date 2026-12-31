import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// An automated accessibility audit: every screen, in light and dark, against WCAG 2.1 A and AA.
// Automated checks catch roughly a third of problems; keyboard and screen-reader passes cover more.

const SCREENS = [
  ["welcome", "./"],
  ["welcome back", "./?back"],
  ["your pillow", "pillow"],
  ["roadmap", "roadmap"],
  ["map", "map"],
  ["concept card", "map?c=hash-map"],
  ["placement", "placement"],
  ["bring LeetCode", "leetcode"],
  ["LeetCode question", "leetcode?choose"],
  ["LeetCode plan", "leetcode?plan"],
  ["today", "today"],
  ["recap", "p/two-sum/recap"],
  ["interview", "interview"],
  ["lesson overview", "p/two-sum"],
] as const;

for (const scheme of ["light", "dark"] as const) {
  test.describe(`${scheme} theme`, () => {
    test.use({ colorScheme: scheme });
    for (const [name, path] of SCREENS) {
      test(`${name} has no WCAG A/AA violations`, async ({ page }) => {
        // Your Pillow with a finished lesson on its shelf.
        if (path === "pillow" || path === "./?back") await page.addInitScript((n) => localStorage.setItem("pillow.notes", n), JSON.stringify([{ slug: "two-sum", title: "Two Sum", trick: "Remember each number you pass. Then ask: is my partner already here?", recognize: "A pair that adds up to a target? Look up the partner.", pattern: "Complement lookup", savedAt: 0, recalls: 0 }]));
        if (path.startsWith("leetcode?")) await page.addInitScript((goal) => localStorage.setItem("pillow.leetcode", JSON.stringify({ solved: ["two-sum", "3sum"], total: 2, at: 1, goal, done: ["two-sum"] })), path.endsWith("plan") ? "refresh" : undefined);
        await page.goto(path);
        // Wait until the screen has rendered and nothing is still loading.
        await page.waitForFunction(() => !!document.querySelector("#root")?.children.length && !document.querySelector("[aria-busy='true']"));
        await page.waitForTimeout(300);
        const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        const summary = result.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length}× e.g. ${v.nodes[0]?.target.join(" ")} — ${v.nodes[0]?.failureSummary?.split("\n")[1]?.trim() ?? ""}`);
        expect(summary, `${name} (${scheme})`).toEqual([]);
      });
    }
  });
}
