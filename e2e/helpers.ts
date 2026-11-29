import { expect, type Page } from "@playwright/test";

/**
 * Walk the slideshow forward to slide `n` (1-based). Question slides can't be skipped (ADR 0021),
 * so any question in the way is answered with its first choice, as a student might.
 */
export async function toSlide(page: Page, n: number) {
  const current = async () => Number((await page.locator(".ss-dots").getAttribute("aria-label"))?.match(/Slide (\d+)/)?.[1] ?? 1);
  for (let guard = 0; guard < 60 && (await current()) < n; guard++) {
    const next = page.getByRole("button", { name: "Next", exact: true });
    if (await next.isVisible() && await next.isEnabled()) { await next.click(); continue; }
    const runAsk = page.locator(".run-ask .choice").first();
    const choice = page.locator(".ss-options .choice").first();
    const cont = page.getByRole("button", { name: "Continue", exact: true }); // not the disabled "Answer First"
    const recallShow = page.getByRole("button", { name: "Show the answer" });
    const showSolution = page.getByRole("button", { name: "Show a solution" });
    if (await page.locator(".ss-editor").isVisible() && !(await page.locator(".ss-verdict.right, .ss-verdict.wrong").isVisible())) {
      // Your turn: fill in the reference solution and run it (the slide unlocks once every case passes).
      await showSolution.click();
      await page.getByRole("button", { name: "Run", exact: true }).click();
      await page.locator(".ss-verdict.right, .ss-verdict.wrong").waitFor({ timeout: 60_000 });
      continue;
    }
    const keyline = page.locator(".ss-keyline-input");
    if (await recallShow.isVisible()) { await recallShow.click(); continue; }
    if (await keyline.isVisible()) { await keyline.fill("0"); await page.getByRole("button", { name: "Check" }).click(); continue; }
    if (await cont.isVisible()) await cont.click();
    else if (await runAsk.isVisible()) await runAsk.click();
    else if (await choice.isVisible()) await choice.click();
    else await page.waitForTimeout(100); // a run still playing towards its question
  }
  await expect(page.locator(".ss-dots")).toHaveAttribute("aria-label", new RegExp(`^Slide ${n} of`));
}
