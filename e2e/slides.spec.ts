import { expect, type Page, test } from "@playwright/test";
import { PROBLEMS } from "../src/content/problems";

// Problems as slideshows (ADR 0020): one screen that never scrolls, one aha per slide, and a few
// questions to tap and ask on every slide.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("pillow.speed", "40"); } catch { /* storage may be unavailable */ } });
});

const evidence = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("pillow.evidence") ?? "[]") as { task: string; correct?: boolean; misconception?: string; concepts: string[] }[]);
const noScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1);
const toSlide = async (page: Page, n: number) => page.getByRole("button", { name: new RegExp(`^Slide ${n}:`) }).click();

test("every problem is eight slides that never scroll, each with questions that answer @phone", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  for (const p of PROBLEMS.filter((x) => x.lesson)) {
    await page.goto(`p/${p.slug}`);
    for (let n = 1; n <= 8; n++) {
      await expect(page.getByRole("list", { name: `Slide ${n} of 8` }), `${p.slug} slide ${n}`).toBeVisible();
      expect(await noScroll(page), `${p.slug} slide ${n} scrolls`).toBe(true);
      const chips = page.locator(".ss-chip").filter({ hasNotText: /↗/ });
      const q = (await chips.first().innerText()).trim();
      await chips.first().click();
      await expect(page.locator(".ss-answer-q")).toHaveText(q);
      await expect(page.locator(".ss-answer-a")).not.toBeEmpty();
      expect(await noScroll(page), `${p.slug} slide ${n} scrolls with an answer open`).toBe(true);
      if (n < 8) await page.getByRole("button", { name: "Next", exact: true }).click();
    }
    await expect(page.getByRole("button", { name: "Done" })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("the aha slide asks before it tells: a wrong answer explains itself, names the misconception, and reaches the map", async ({ page }) => {
  await page.goto("p/two-sum");
  await toSlide(page, 4);
  await expect(page.getByText("The trick")).toHaveCount(0);
  await page.getByRole("button", { name: "A hash map wouldn’t help: it has to check all its keys too." }).click();
  await expect(page.locator(".ss-reply")).toContainText("Not quite.");
  await expect(page.getByLabel("The trick")).toBeVisible();
  const log = await evidence(page);
  expect(log).toContainEqual(expect.objectContaining({ task: "reason", correct: false, misconception: "lookup-scans" }));
  await page.goto("map");
  await expect(page.locator(".next-row")).toContainText("Fix");
  await page.getByRole("button", { name: /^Instant lookup \(O\(1\) lookup\) \(Needs work\)/ }).click();
  await expect(page.locator(".concept")).toContainText("looking something up in a hash map means scanning every key");
});

test("a run plays on its slide, steps on request, and counts as watched, never as understood @phone", async ({ page }) => {
  await page.goto("p/binary-search");
  await toSlide(page, 2);
  await page.getByRole("button", { name: "Pause" }).click();
  const count = page.locator(".step-count");
  const before = await count.innerText();
  await page.getByRole("button", { name: "Step forward" }).click();
  await expect(count).not.toHaveText(before);
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByRole("button", { name: "Replay" })).toBeVisible({ timeout: 30_000 });
  const log = await evidence(page);
  expect(log.some((e) => e.task === "exposure")).toBe(true);
  expect(log.some((e) => e.correct === true)).toBe(false);
});

test("write it yourself on a slide: a wrong solution shows the failing case; a right one is checked for speed @phone", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("p/two-sum");
  await toSlide(page, 7);
  const editor = page.getByLabel("Your solution, in Python");
  await editor.fill("def two_sum(nums, target):\n    return [0, 1]\n");
  await page.getByRole("button", { name: "Run" }).click();
  await expect(page.locator(".ss-verdict")).toContainText(/pass\. On .*expected/, { timeout: 60_000 });
  expect(await noScroll(page)).toBe(true);
  await editor.fill("def two_sum(nums, target):\n    seen = {}\n    for i, x in enumerate(nums):\n        if target - x in seen:\n            return [seen[target - x], i]\n        seen[x] = i\n    return []\n");
  await page.getByRole("button", { name: "Run" }).click();
  await expect(page.locator(".ss-verdict")).toContainText("That’s the fast way.", { timeout: 60_000 });
  const log = await evidence(page);
  expect(log).toContainEqual(expect.objectContaining({ task: "implement", correct: true }));
});

test("the last slide keeps the trick, how to spot it, and what to practise next; Done goes home", async ({ page }) => {
  await page.goto("p/binary-search");
  await toSlide(page, 8);
  await expect(page.getByText("Spot it when")).toBeVisible();
  await expect(page.locator(".ss-next .ss-chip")).toHaveCount(3);
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("combobox")).toBeVisible();
});

test("arrow keys move between slides", async ({ page }) => {
  await page.goto("p/two-sum");
  await expect(page.getByRole("list", { name: "Slide 1 of 8" })).toBeVisible(); // loaded first
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("list", { name: "Slide 2 of 8" })).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("list", { name: "Slide 1 of 8" })).toBeVisible();
});

test("the hidden stats page measures understanding, drop-off and guessing, from this browser only", async ({ page }) => {
  await page.goto("p/two-sum");
  await page.getByRole("button", { name: /^Slide 4:/ }).click();
  await page.getByRole("button", { name: "Scan back through the numbers you’ve passed." }).click();
  const log = await page.evaluate(() => JSON.parse(localStorage.getItem("pillow.evidence") ?? "[]"));
  expect(typeof log.at(-1).ms).toBe("number");
  await page.goto("stats");
  await expect(page.getByRole("heading", { name: "Understanding rate" })).toBeVisible();
  await expect(page.getByRole("row", { name: /Two Sum/ })).toContainText("0 of");
  await expect(page.getByText(/of 1 visits reached the last slide/)).toBeVisible();
  await expect(page.getByRole("row", { name: /^aha/ })).toContainText("1");
  await expect(page.locator(".stats-big")).toContainText("of 1");
});
