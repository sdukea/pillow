import { toSlide } from "./helpers";
import { expect, type Page, test } from "@playwright/test";
import { DIAGNOSTIC } from "../src/diagnostic/questions";

// Whole journeys for three kinds of student, from a fresh start, through the real screens.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("pillow.speed", "40"); } catch { /* storage may be unavailable */ } });
});

/** Answer the placement check: right for weeks before `stopAt`, then wrong twice (or all right if stopAt > 15). */
async function placement(page: Page, stopAt: number) {
  await page.goto("placement");
  for (let week = 1; week <= 15; week++) {
    const q = DIAGNOSTIC.find((d) => d.week === week && d.facet === "recognition")!;
    if (week < stopAt) {
      await page.getByRole("button", { name: q.choices[0], exact: true }).click();
      await page.getByRole("button", { name: "Continue" }).click();
      continue;
    }
    await page.getByRole("button", { name: q.choices[1], exact: true }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    const second = DIAGNOSTIC.find((d) => d.week === week && d.facet === "explanation")!;
    await page.getByRole("button", { name: second.choices[1], exact: true }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    return;
  }
}

test("a beginner starts at week 1 with Two Sum, and their first answers come back for review @phone", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Find your starting week" }).click();
  await page.getByRole("button", { name: "I haven’t learned this yet" }).click();
  await expect(page.getByRole("heading", { name: "Week 1: Arrays and hashing" })).toBeVisible();
  await page.getByRole("button", { name: "Open Your Pillow" }).click();
  await expect(page.locator(".yp-today")).toContainText("Start here: Two Sum");
  await page.getByRole("button", { name: "Start the lesson" }).click();
  await expect(page).toHaveURL(/\/p\/two-sum$/);
  await expect(page.getByRole("list", { name: "Slide 1 of 8" })).toBeVisible();
  // On the aha slide, find the trick: a right answer is evidence. A week later it's due for review.
  await toSlide(page, 4);
  await page.getByRole("button", { name: "Remember every number you pass in a hash map, and look the partner up." }).click();
  await expect(page.locator(".ss-reply")).toContainText("Yes.");
  await page.evaluate(() => {
    const week = 7 * 86_400_000;
    const log = JSON.parse(localStorage.getItem("pillow.evidence") ?? "[]").map((e: { at: number }) => ({ ...e, at: e.at - week }));
    localStorage.setItem("pillow.evidence", JSON.stringify(log));
  });
  await page.goto("./");
  await expect(page.locator(".yp-today")).toContainText("to review");
  await expect(page.getByRole("button", { name: "Start today’s session" })).toBeVisible();
});

test("an intermediate student who knows weeks 1–3 starts at week 4, on Valid Parentheses", async ({ page }) => {
  await placement(page, 4);
  await expect(page.getByRole("heading", { name: "Week 4: Stacks" })).toBeVisible();
  await page.getByRole("button", { name: "Open Your Pillow" }).click();
  await expect(page.locator(".yp-ready")).toHaveText("Week 4: stacks");
  await expect(page.locator(".yp-today")).toContainText("Valid Parentheses");

});

test("an advanced student who passes every week lands on review and mock interviews, and can start one", async ({ page }) => {
  await placement(page, 16);
  await expect(page.getByRole("heading", { name: "Week 16: Review and mock interviews" })).toBeVisible();
  await page.getByRole("button", { name: "Open Your Pillow" }).click();
  await expect(page.locator(".yp-ready")).toHaveText("Week 16: review and mock interviews");
  await page.getByRole("button", { name: "Mock interview", exact: true }).click();
  await page.getByRole("button", { name: "Start the Interview" }).click();
  await expect(page.locator(".iv-statement")).toBeVisible();
  await expect(page.getByText("What would you ask before starting?")).toBeVisible();
});
