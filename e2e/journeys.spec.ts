import { expect, type Page, test } from "@playwright/test";
import { DIAGNOSTIC } from "../src/diagnostic/questions";

// Whole journeys for three kinds of student, from a fresh start, through the real screens.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("pillow.speed", "40"); } catch { /* storage may be unavailable */ } });
});

/** Answer the placement check: right for weeks before `stopAt`, then wrong twice (or all right if stopAt > 15). */
async function placement(page: Page, stopAt: number) {
  await page.goto("./");
  await page.getByRole("button", { name: /Already know some of this/ }).click();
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
  await page.getByRole("button", { name: /Already know some of this/ }).click();
  await page.getByRole("button", { name: "I haven’t learned this yet" }).click();
  await expect(page.getByRole("heading", { name: "Week 1: Arrays and hashing" })).toBeVisible();
  await page.getByRole("button", { name: "Open Your Roadmap" }).click();
  await expect(page.getByText(/Week 1 of 16/)).toBeVisible();
  await page.locator(".rm-next").click();
  await expect(page).toHaveURL(/\/p\/two-sum$/);
  await expect(page.getByText("What this problem teaches", { exact: false })).toBeVisible();
  // Watch the slow way (answering its two questions), then work through "Your turn" until each
  // answer is right: that's evidence. A week later, those concepts are due for review.
  await page.locator(".learn-next .next").click();
  for (let q = 0; q < 2; q++) {
    const card = page.locator(".ask-card").last();
    await expect(card).toBeVisible({ timeout: 40_000 });
    await card.locator(".choice:not([disabled])").first().click();
  }
  await expect(page.locator(".learn-next .next")).toBeEnabled({ timeout: 40_000 });
  await page.locator(".learn-next .next").click();
  const think = page.locator(".think");
  await expect(think).toBeVisible();
  for (;;) {
    while (!(await think.locator(".think-reply.right").isVisible())) await think.locator(".choice:not([disabled])").first().click();
    const more = page.getByRole("button", { name: "Next Question" });
    if (await more.isVisible()) await more.click(); else break;
  }
  await page.evaluate(() => {
    const week = 7 * 86_400_000;
    const log = JSON.parse(localStorage.getItem("pillow.evidence") ?? "[]").map((e: { at: number }) => ({ ...e, at: e.at - week }));
    localStorage.setItem("pillow.evidence", JSON.stringify(log));
  });
  await page.goto("./");
  await expect(page.getByRole("button", { name: /to keep/ })).toBeVisible();
});

test("an intermediate student who knows weeks 1–3 starts at week 4, on Valid Parentheses", async ({ page }) => {
  await placement(page, 4);
  await expect(page.getByRole("heading", { name: "Week 4: Stacks" })).toBeVisible();
  await page.getByRole("button", { name: "Open Your Roadmap" }).click();
  await expect(page.getByText(/Week 4 of 16/)).toBeVisible();
  await expect(page.locator(".rm-next")).toContainText("Valid Parentheses");
  await page.goto("./");
  await expect(page.locator(".home-next .next-row").first()).toContainText("Valid Parentheses");
});

test("an advanced student who passes every week lands on review and mock interviews, and can start one", async ({ page }) => {
  await placement(page, 16);
  await expect(page.getByRole("heading", { name: "Week 16: Review and mock interviews" })).toBeVisible();
  await page.getByRole("button", { name: "Open Your Roadmap" }).click();
  await expect(page.getByText(/Week 16 of 16/)).toBeVisible();
  await page.goto("interview");
  await page.getByRole("button", { name: "Start the Interview" }).click();
  await expect(page.locator(".iv-statement")).toBeVisible();
  await expect(page.getByText("What would you ask before starting?")).toBeVisible();
});
