import { toSlide } from "./helpers";
import { expect, type Page, test } from "@playwright/test";
import { PROBLEMS } from "../src/content/problems";

// Runs play at reading speed for people; here they play 40× faster so the suite stays quick.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("pillow.speed", "40"); } catch { /* not every page allows storage */ } });
});

/** Fail the test on any uncaught error or console error. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  return errors;
}

/** Open Home's menu and pick an item (Home itself is only a search box). */
async function menu(page: Page, item: string) {
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("menuitem", { name: new RegExp(`^${item}`) }).click();
}




test("stepping through a run shows each step's explanation, one at a time", async ({ page }) => {
  await page.goto("p/two-sum");
  await toSlide(page, 2);
  // The run opens on its question; answer it, continue, then step.
  await page.locator(".run-ask .choice").first().click({ timeout: 30_000 });
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  const explain = page.locator(".run-say");
  const count = page.locator(".stepper .step-count");
  const before = await count.innerText();
  await page.getByRole("button", { name: "Step forward" }).click();
  await expect(count).not.toHaveText(before);
  await expect(explain).not.toHaveText(" ");
  await page.getByRole("button", { name: "Step back" }).click();
  await expect(count).toHaveText(before);
});

test("Home is only a search box; the menu leads to everything else, and the roadmap says where to start", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("combobox")).toBeFocused();
  await expect(page.getByRole("main").getByRole("button")).toHaveCount(1); // just the menu
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("menuitem")).toHaveText(["Roadmap", "Review", "Which trick?", "Mock interview", "Your map"]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menuitem")).toHaveCount(0);
  await menu(page, "Roadmap");
  await expect(page.locator(".rm-next")).toContainText("Two Sum");
  await page.locator(".rm-next").click();
  await expect(page).toHaveURL(/\/p\/two-sum$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("add up to a target");
});

test("search makes no false promise: an unknown problem says so, and Explain needs the server", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("combobox").fill("Quantum Teleport Frobnicator");
  await expect(page.getByText("No lesson for that yet.")).toBeVisible();
  await page.getByRole("combobox").press("Enter");
  await expect(page).not.toHaveURL(/explain/); // nothing to open without a server
  await page.goto("explain?q=Merge%20Intervals");
  await expect(page.getByText("Explaining new problems needs Pillow’s server", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Choose a Ready Problem" }).click();
  await expect(page.getByRole("combobox")).toBeVisible();
});

test("an unknown address says so and links home", async ({ page }) => {
  await page.goto("somewhere/else");
  await expect(page.getByRole("heading", { name: "Not Found" })).toBeVisible();
  await page.getByRole("link", { name: "Search for a problem" }).click();
  await expect(page.getByRole("combobox")).toBeVisible();
});

test("the roadmap starts at week 1, opens built lessons, and links planned problems to LeetCode @phone", async ({ page }) => {
  await page.goto("./");
  await menu(page, "Roadmap");
  await expect(page.getByRole("heading", { name: "Roadmap" })).toBeVisible();
  await expect(page.getByText(/Week 1 of 16 · 205 problems/)).toBeVisible();
  const week1 = page.locator(".rm-week.now");
  await expect(week1.getByText("Arrays and hashing")).toBeVisible();
  // A problem without a lesson opens its own page in Pillow (never a dead end), with the LeetCode link there.
  await week1.getByRole("button", { name: /Contains Duplicate/ }).click();
  await expect(page).toHaveURL(/\/p\/contains-duplicate$/);
  await expect(page.getByRole("link", { name: /on LeetCode/ })).toHaveAttribute("href", "https://leetcode.com/problems/contains-duplicate/");
  await page.goBack();
  await page.getByRole("tab", { name: "All tiers" }).click();
  await expect(page.locator(".rm-row")).not.toHaveCount(75);
  await week1.getByRole("button", { name: "Hash maps", exact: true }).click();
  await expect(page).toHaveURL(/map\?c=hash-map/);
  await page.goBack();
  await page.locator(".rm-next").click();
  await expect(page).toHaveURL(/\/p\/two-sum$/);
});

test("a concept's card shows what you've shown, one dimension at a time @phone", async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => {
    const H = 3_600_000, now = Date.now();
    const e = (at: number, task: string, correct: boolean, problem = "two-sum") => ({ at: now - at * H, task, problem, concepts: ["hash-map"], correct, detail: `${task} on ${problem}` });
    localStorage.setItem("pillow.evidence", JSON.stringify([e(20, "predict", true), e(19, "complexity", true), e(1, "implement", false)]));
  });
  await page.goto("map?c=hash-map");
  const card = page.locator(".concept");
  await expect(card.getByRole("heading", { name: "What you’ve shown" })).toBeVisible();
  const level = (name: string) => card.locator(".mdim").filter({ hasText: name }).locator(".dim-level");
  await expect(level("Met it")).toHaveText("Solid");
  await expect(level("Spot it")).toHaveText("Not yet");
  await expect(level("Explain it")).toHaveText("Solid");
  await expect(level("Write it")).toHaveText("Not yet");
  await expect(level("Use it elsewhere")).toHaveText("Started");
  await expect(level("Keep it")).toHaveText("Started"); // right answers only an hour apart: never kept across sessions
  expect(errors).toEqual([]);
});

test("the placement check finds a starting week from right answers only, and the roadmap starts there @phone", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./");
  await menu(page, "Roadmap");
  await page.getByRole("button", { name: "Find your starting week" }).click();
  await expect(page.getByRole("heading", { name: "Find your starting week" })).toBeVisible();
  const answer = async (text: string, verdict: string) => {
    await page.getByRole("button", { name: text }).click();
    await expect(page.locator(".ask-verdict")).toHaveText(verdict);
    await page.getByRole("button", { name: "Continue" }).click();
  };
  await answer("A set of the values seen so far", "Right.");
  await answer("A pointer at each end, moving inwards", "Right.");
  await answer("Sort the characters first", "Not quite.");
  await expect(page.getByText("A second chance on this week")).toBeVisible();
  await answer("prefix[5] − prefix[2]", "Not quite.");
  await expect(page.getByRole("heading", { name: "Week 3: Sliding windows and running totals" })).toBeVisible();
  const recorded = await page.evaluate(() => JSON.parse(localStorage.getItem("pillow.evidence") ?? "[]").map((e: { task: string; week: number }) => `${e.task}:${e.week}`));
  expect(recorded).toEqual(["diagnostic:1", "diagnostic:2"]);
  await page.getByRole("button", { name: "Open Your Roadmap" }).click();
  await expect(page.getByText(/Week 3 of 16/)).toBeVisible();
  await expect(page.locator(".rm-next")).toContainText("Longest Substring Without Repeating Characters");

  expect(errors).toEqual([]);
});

test("a beginner can stop the placement check at once, and starts at week 1", async ({ page }) => {
  await page.goto("placement");
  await page.getByRole("button", { name: "I haven’t learned this yet" }).click();
  await expect(page.getByRole("heading", { name: "Week 1: Arrays and hashing" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("pillow.evidence"))).toBeNull();
});

test("reviews: the menu shows what's due, a miss shows the refresher, and answers become history @phone", async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    const D = 86_400_000, now = Date.now();
    // Graphs, learnt 20 days ago and never reviewed: due. It has no lesson, so its review asks when to use it.
    localStorage.setItem("pillow.evidence", JSON.stringify([{ at: now - 20 * D, task: "recall", problem: "review", concepts: ["graphs"], correct: true, detail: "seed" }]));
  });
  await page.goto("./");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("menuitem", { name: /^Review.*1 due/ }).click();
  // The concept's name is the answer here, so only the kind of question shows until it's answered.
  await expect(page.locator(".rv-kind")).toHaveText("When to use it");
  await page.locator(".choice").filter({ hasNotText: /^Graphs$/ }).first().click(); // any wrong one
  await expect(page.locator(".rv-kind")).toHaveText("Graphs · When to use it");
  await expect(page.getByText("Not this time. Here’s the refresher:")).toBeVisible();
  await expect(page.locator(".rv-refresh .facts li").first()).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "0 of 1 remembered" })).toBeVisible();
  await expect(page.locator(".rv-history li")).toContainText("Graphs");
  const recorded = await page.evaluate(() => JSON.parse(localStorage.getItem("pillow.evidence")!).filter((e: { review?: boolean }) => e.review));
  expect(recorded).toHaveLength(1);
  expect(recorded[0]).toMatchObject({ task: "recall", problem: "review", concepts: ["graphs"], correct: false });
  // Missed, so it's "Needs work" now, not due for review: the menu shows nothing due.
  await page.goto("./");
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("menuitem", { name: "Review", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("a mock interview on an unseen problem: five stages, hidden tests, then a report that becomes evidence @phone", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  await page.goto("./");
  await menu(page, "Mock interview");
  await page.getByRole("button", { name: "Start the Interview" }).click();
  await expect(page.getByText("Given a list of integers")).toBeVisible();
  // Clarify: the three that matter.
  for (const q of ["Is the list sorted?", "How long can the list be?", "Can the list be empty?"]) await page.getByText(q).click();
  await page.getByRole("button", { name: /^Ask/ }).click();
  await expect(page.getByText("Up to 100,000 numbers")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  // Approach and its cost.
  await page.getByText("Remember the values seen so far in a set").click();
  await page.getByRole("radio", { name: "O(n)", exact: true }).click();
  await page.getByRole("button", { name: "Next" }).click();
  // Write it: run the example, then submit to the hidden tests.
  await page.getByLabel("Your solution, in Python").fill("def contains_duplicate(nums):\n    seen = set()\n    for x in nums:\n        if x in seen:\n            return True\n        seen.add(x)\n    return False\n");
  await page.getByRole("button", { name: "Run the Example" }).click();
  await expect(page.getByText("The example gives the right answer.")).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByText("How does the running time of your code grow?")).toBeVisible({ timeout: 60_000 });
  await page.getByRole("radio", { name: "O(n)", exact: true }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByText("Sort the list in place, then compare neighbours").click();
  await page.getByRole("button", { name: "Finish" }).click();
  // The report.
  await expect(page.getByRole("heading", { name: "Passed" })).toBeVisible();
  await expect(page.locator(".iv-row.pass")).toHaveCount(5);
  await expect(page.getByText(/All \d+ tests pass, and it grows like O\(n\)/)).toBeVisible();
  const stages = await page.evaluate(() => JSON.parse(localStorage.getItem("pillow.evidence")!).filter((e: { task: string }) => e.task === "interview").map((e: { stage: string; correct: boolean }) => `${e.stage}:${e.correct}`));
  expect(stages).toEqual(["clarify:true", "approach:true", "implement:true", "complexity:true", "follow-up:true"]);
  // The next interview is a different, unseen problem.
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("Readiness: 1 of your last 1 passed")).toBeVisible();
  await page.getByRole("button", { name: "Start the Interview" }).click();
  await expect(page.getByText("Given a list of integers")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("a mock interview with wrong turns says exactly what was missed, and doesn't pass", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("interview");
  await page.getByRole("button", { name: "Start the Interview" }).click();
  await page.getByText("Should I print the answer or return it?").click();
  await page.getByRole("button", { name: /^Ask/ }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByText("Compare every pair of numbers").click();
  await page.getByRole("radio", { name: "O(n)", exact: true }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Submit" }).click(); // only the starter: fails
  await expect(page.getByText("How does the running time of your code grow?")).toBeVisible({ timeout: 60_000 });
  await page.getByRole("radio", { name: "O(n²)", exact: true }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByText("Keep using a set").click();
  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page.getByRole("heading", { name: "Not yet" })).toBeVisible();
  // Missed: clarify, the code, the follow-up. Partly: an approach that works but isn't optimal, and a
  // cost that matches it though there was no working code to measure.
  await expect(page.locator(".iv-row.miss")).toHaveCount(3);
  await expect(page.locator(".iv-row.partial")).toHaveCount(2);
  await expect(page.getByText("That matches the approach you chose, but there was no working code to measure.")).toBeVisible();
  await expect(page.getByText(/None of your questions would change the solution/)).toBeVisible();
});
