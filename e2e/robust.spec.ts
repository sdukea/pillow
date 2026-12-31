import { toSlide } from "./helpers";
import { expect, test } from "@playwright/test";

// Saved data can be corrupted (an old version, a manual edit, a half-written value). Every screen
// must still open, without crashing to the error screen.

const GARBAGE = ["not json{", "null", "42", "\"a string\"", "{\"x\":1}", "[1, \"two\", null, {\"at\": \"soon\"}]"];
const KEYS = ["pillow.evidence", "pillow.notes", "pillow.words", "pillow.leetcode", "pillow.focus", "pillow.recent", "pillow.shelf", "pillow.interviews", "pillow.placement", "pillow.planStart", "pillow.speed", "pillow.mapMode", "pillow.roadmapTiers", "pillow.code.two-sum"];
const SCREENS = ["./", "today", "roadmap", "map", "map?c=hash-map", "placement", "interview", "leetcode", "pillow", "p/two-sum", "p/two-sum/recap"];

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

test("the Content Security Policy is in place and blocks nothing Pillow needs, including Python", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text()); });
  page.on("pageerror", (e) => violations.push(e.message));
  await page.addInitScript(() => { try { localStorage.setItem("pillow.speed", "40"); } catch { /* storage may be unavailable */ } });
  // Home's font is served from here, so the policy lets it load.
  await page.goto("./");
  expect(await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].some((f) => /Nunito/.test(f.family) && f.status === "loaded"); })).toBe(true);
  await page.goto("p/two-sum");
  expect(await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content")).toContain("script-src 'self' 'wasm-unsafe-eval'");
  await toSlide(page, 5); // your turn: the student's code runs in Python in the browser
  await page.getByRole("button", { name: "Show a solution" }).click();
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.locator(".ss-verdict")).toContainText("That’s the fast way.", { timeout: 60_000 });
  expect(violations).toEqual([]);
});
