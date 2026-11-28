import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// An automated accessibility audit: every screen, in light and dark, against WCAG 2.1 A and AA.
// Automated checks catch roughly a third of problems; keyboard and screen-reader passes cover more.

const SCREENS = [
  ["home", "./"],
  ["roadmap", "roadmap"],
  ["map", "map"],
  ["concept card", "map?c=hash-map"],
  ["placement", "placement"],
  ["review", "review"],
  ["interview", "interview"],
  ["lesson overview", "p/two-sum"],
  ["full lesson", "p/two-sum/lesson"],
  ["playground", "p/two-sum/play"],
] as const;

for (const scheme of ["light", "dark"] as const) {
  test.describe(`${scheme} theme`, () => {
    test.use({ colorScheme: scheme });
    for (const [name, path] of SCREENS) {
      test(`${name} has no WCAG A/AA violations`, async ({ page }) => {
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
