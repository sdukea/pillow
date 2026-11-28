import { expect, test } from "@playwright/test";

// Saved data can be corrupted (an old version, a manual edit, a half-written value). Every screen
// must still open, without crashing to the error screen.

const GARBAGE = ["not json{", "null", "42", "\"a string\"", "{\"x\":1}", "[1, \"two\", null, {\"at\": \"soon\"}]"];
const KEYS = ["pillow.evidence", "pillow.notes", "pillow.recent", "pillow.shelf", "pillow.interviews", "pillow.placement", "pillow.planStart", "pillow.speed", "pillow.mapMode", "pillow.roadmapTiers", "pillow.code.two-sum"];
const SCREENS = ["./", "roadmap", "map", "map?c=hash-map", "placement", "review", "interview", "p/two-sum", "p/two-sum/lesson", "p/two-sum/play"];

for (const [i, junk] of GARBAGE.entries()) {
  test(`every screen survives corrupted saved data (${i + 1}: ${junk.slice(0, 12)})`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(({ keys, junk }) => { for (const k of keys) localStorage.setItem(k, junk); }, { keys: KEYS, junk });
    for (const path of SCREENS) {
      await page.goto(path);
      await page.waitForFunction(() => !!document.querySelector("#root")?.children.length && !document.querySelector("[aria-busy='true']"));
      await expect(page.getByRole("heading", { name: "Something Broke" }), path).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });
}
