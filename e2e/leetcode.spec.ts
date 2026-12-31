import { expect, type Page, test } from "@playwright/test";

// Bring your LeetCode (ADR 0027): read a list, answer one question, follow the plan.

const pair = (slug: string, status: string | null) => ({ stat: { question__title_slug: slug }, status });
const LIST = JSON.stringify({ user_name: "someone", stat_status_pairs: [pair("two-sum", "ac"), pair("3sum", "ac"), pair("house-robber", "ac"), pair("not-on-the-roadmap", "ac"), pair("coin-change", "notac")] });

const paste = (page: Page, text: string) => page.locator("#lc-paste").evaluate((el, t) => {
  const data = new DataTransfer();
  data.setData("text", t);
  el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
}, text);
const saved = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null"), key);
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test("bring LeetCode in, choose to refresh, and work through one problem per pattern @phone", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "I already know some" }).click();
  await expect(page.getByRole("button", { name: "Take a quick check Find my level" })).toBeVisible();
  await page.getByRole("button", { name: "Bring what I’ve solved Use LeetCode" }).click();
  await expect(page.getByRole("link", { name: /Open my list/ })).toHaveAttribute("href", "https://leetcode.com/api/problems/all/");
  await expect(page.getByText("No password needed.", { exact: false })).toBeVisible();
  await paste(page, LIST); // read on paste, without a button
  await expect(page.getByText("4 solved · 3 on the roadmap")).toBeVisible();
  await expect(page.getByRole("heading", { name: "What next?" })).toBeVisible();
  expect(await fits(page)).toBe(true);
  await page.getByRole("button", { name: /^Refresh what I’ve solved/ }).click();
  await expect(page.getByText("0 of 3 patterns refreshed")).toBeVisible();
  await expect(page.locator(".lc-next h3")).toHaveText("Two Sum");
  await expect(page.getByRole("list", { name: "Your plan" }).getByRole("listitem")).toHaveCount(3);
  expect(await fits(page)).toBe(true);
  // Solving it elsewhere is a plan, never evidence of understanding.
  expect(await saved(page, "pillow.evidence")).toBeNull();
  // Home's one button follows the plan.
  await page.goto("./");
  await page.getByRole("button", { name: "Continue my refresh" }).click();
  await expect(page).toHaveURL(/\/p\/two-sum$/);
});

test("a problem without a lesson moves the plan on when they say they solved it, to the end", async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("pillow.leetcode", JSON.stringify({ solved: ["3sum", "house-robber"], total: 2, at: 1, goal: "refresh", done: [] }));
  });
  await page.goto("leetcode");
  await page.getByRole("button", { name: "Open the problem" }).click();
  const first = page.url();
  await page.getByRole("button", { name: "I solved it: next" }).click();
  await expect(page).not.toHaveURL(first);
  await page.getByRole("button", { name: "I solved it: next" }).click();
  await expect(page).toHaveURL(/\/leetcode$/);
  await expect(page.getByRole("heading", { name: "You’re back on track" })).toBeVisible();
  expect(await saved(page, "pillow.evidence")).toBeNull();
  await page.getByRole("button", { name: "Keep going" }).click();
  await expect(page.getByText(/core problems to go$/)).toBeVisible();
});

test("keep going offers only core problems not solved yet; a list can be typed or a file; it can be removed", async ({ page }) => {
  await page.goto("leetcode");
  await page.locator("#lc-paste").fill("my_username");
  await page.getByRole("button", { name: "Read it" }).click();
  await expect(page.getByRole("alert")).toContainText("A username only shows your latest solves");
  await page.locator("input[type=file]").setInputFiles({ name: "all.json", mimeType: "application/json", buffer: Buffer.from(LIST.slice(0, -30)) });
  await expect(page.getByRole("alert")).toContainText("cut off");
  await page.locator("#lc-paste").fill("1. Two Sum\n217. Contains Duplicate");
  await page.getByRole("button", { name: "Read it" }).click();
  await page.getByRole("button", { name: /^Keep going/ }).click();
  await expect(page.getByRole("list", { name: "Your plan" })).not.toContainText(/Two Sum|Contains Duplicate/);
  await page.getByRole("button", { name: "Read my LeetCode again" }).click();
  await page.locator("input[type=file]").setInputFiles({ name: "all.json", mimeType: "application/json", buffer: Buffer.from(LIST) });
  await expect(page.getByText("4 solved · 3 on the roadmap")).toBeVisible();
  await expect(page.getByText(/core problems to go$/)).toBeVisible(); // the choice is kept
  await page.getByRole("button", { name: "Remove it" }).click();
  await expect(page.locator("#lc-paste")).toBeVisible();
  expect(await saved(page, "pillow.leetcode")).toBeNull();
});
