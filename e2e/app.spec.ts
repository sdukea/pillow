import { toSlide } from "./helpers";
import { expect, type Page, test } from "@playwright/test";
import { chaptersOf } from "../src/workspace/chapters";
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

test("changing the input re-runs both approaches in real Python @phone", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("p/two-sum/play");
  const totals = page.locator(".lane-count span");
  await expect(totals.first()).toHaveText(/\d/); // the screen loads as its own chunk: wait for it
  const before = await totals.allTextContents();
  // Raise the 2 (index 4) to 3 with the keyboard: same as dragging it up a notch.
  await page.getByRole("button", { name: /^Item 5: 2\./ }).press("ArrowUp");
  await expect(page.getByRole("button", { name: /^Item 5: 3\./ })).toBeVisible();
  await expect.poll(async () => (await totals.allTextContents()).join(), { timeout: 45_000 }).not.toBe(before.join());
  // Undo puts it back, and the example's traces return instantly.
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: /^Item 5: 2\./ })).toBeVisible();
  await expect.poll(async () => (await totals.allTextContents()).join()).toBe(before.join());
  expect(errors).toEqual([]);
});

test("a sorted input stays sorted while you play with it", async ({ page }) => {
  await page.goto("p/binary-search/play");
  const first = page.getByRole("button", { name: /^Item 1: 1\./ });
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: /^Item 1: / }).press("ArrowUp");
  await page.getByRole("button", { name: /^Item 2: / }).focus();
  const values = await page.locator(".ed-cell:not(.ed-add)").allTextContents();
  const nums = values.map(Number);
  expect(nums).toEqual([...nums].sort((a, b) => a - b));
  expect(new Set(nums).size).toBe(nums.length);
  await expect(first).toHaveCount(0);
});

test("a tree grows where you tap, and both approaches re-run on it", async ({ page }) => {
  await page.goto("p/maximum-depth-of-binary-tree/play");
  const totals = page.locator(".lane-count span");
  await expect(totals.first()).toHaveText(/\d/); // wait for the screen's chunk, or "before" is empty and the check is hollow
  const before = (await totals.allTextContents()).join();
  await page.getByRole("button", { name: "Add a node here" }).nth(2).click();
  await expect(page.locator(".tree-ed .tnode:not(.ghost)")).toHaveCount(6);
  await expect.poll(async () => (await totals.allTextContents()).join(), { timeout: 45_000 }).not.toBe(before);
  // Tapping a node prunes it.
  await page.getByRole("button", { name: /^Node 9: remove it/ }).click();
  await expect(page.locator(".tree-ed .tnode:not(.ghost)")).toHaveCount(5);
});

test("drag time to the end: the race finishes and keeps the note @phone", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("p/binary-search/play");
  const time = page.getByRole("slider", { name: /^Time/ });
  await time.fill(await time.getAttribute("max") ?? "0");
  await expect(page.locator(".lane.done")).toHaveCount(2);
  await expect(page.locator(".lane.winner")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Saved to Notes" })).toBeVisible();
  // Home is search only now (ADR 0020); the saved note shows up in reviews when it's due.
  const notes = await page.evaluate(() => JSON.parse(localStorage.getItem("pillow.notes") ?? "[]").map((n: { slug: string }) => n.slug));
  expect(notes).toContain("binary-search");
  expect(errors).toEqual([]);
});

test("the size slider shows the gap grow, with real numbers", async ({ page }) => {
  await page.goto("p/two-sum/play");
  const n = page.getByRole("slider", { name: "Input size" });
  await n.fill("4");
  await expect(page.locator(".grow-n strong")).toHaveText("128");
  await expect(page.locator(".grow-num").first()).toHaveText("16,510");
  await expect(page.locator(".grow-ratio")).toHaveText("×32");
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

for (const problem of PROBLEMS) {
  test(`${problem.title}: every lesson chapter opens from a deep link`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const c of chaptersOf(problem)) {
      await page.goto(`p/${problem.slug}/lesson?chapter=${c.id}`);
      await expect(page.getByRole("button", { name: new RegExp(c.label) }).first()).toHaveAttribute("aria-current", "page");
      await expect(page.locator("article.chapter, .player").first()).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
}

test("the player steps, jumps to the end, and shows the real result", async ({ page }) => {
  await page.goto("p/two-sum/lesson?chapter=hash-map");
  const counter = page.locator(".controls .count");
  await expect(counter).toHaveText(/^1 \//);
  await page.getByRole("button", { name: /Forward one step/ }).click();
  await expect(counter).toHaveText(/^2 \//);
  await page.keyboard.press("End");
  await expect(page.locator(".result, .narration.final").first()).toBeVisible();
  await expect(page.locator(".story")).toContainText("Returned [4, 5]");
});

test("a custom input runs in Python in the browser, on every approach @phone", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("p/two-sum/lesson?chapter=hash-map");
  await page.getByRole("button", { name: "Try your own input" }).click();
  await page.getByLabel("nums").fill("[4, 9, 1, 6, 5]");
  await page.getByLabel("target").fill("11");
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.locator(".example")).toHaveText("nums = [4, 9, 1, 6, 5], target = 11");
  // Python loads on first use; give it time, then check the real answer.
  await expect(page.getByText(/^Starting with nums = \[4, 9, 1, 6, 5\]/)).toBeVisible({ timeout: 45_000 });
  await page.keyboard.press("End");
  await expect(page.locator(".story")).toContainText("Returned [3, 4]");

  // The same input carries over to the other approach.
  await page.getByRole("button", { name: /Brute force/ }).first().click();
  await expect(page.locator(".example")).toHaveText("nums = [4, 9, 1, 6, 5], target = 11");
  await expect(page.getByText(/^Starting with nums = \[4, 9, 1, 6, 5\]/)).toBeVisible();
  await page.keyboard.press("End");
  await expect(page.locator(".story")).toContainText("Returned [3, 4]");

  await page.getByRole("button", { name: "Back to the example" }).click();
  await expect(page.locator(".example")).toHaveText(PROBLEMS[0].exampleLabel);
  expect(errors).toEqual([]);
});

test("bad input is explained, and nothing runs", async ({ page }) => {
  await page.goto("p/binary-search/lesson?chapter=halving");
  await page.getByRole("button", { name: "Try your own input" }).click();
  await page.getByLabel("nums").fill("[1, 5, 3]");
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByText("The list must be sorted: 5 comes before 3.")).toBeVisible();
  await expect(page.getByLabel("nums")).toHaveAttribute("aria-invalid", "true");
});

test("an edge case can be picked in one click", async ({ page }) => {
  await page.goto("p/maximum-depth-of-binary-tree/lesson?chapter=recursion");
  await page.getByRole("button", { name: "Try your own input" }).click();
  await page.getByRole("button", { name: "root = []" }).click();
  await expect(page.getByText("Starting with root = []")).toBeVisible({ timeout: 45_000 });
  await page.keyboard.press("End");
  await expect(page.locator(".story")).toContainText("Returned 0");
});

test("playgrounds and lesson pages never scroll sideways on a phone @phone", async ({ page }) => {
  for (const p of PROBLEMS) {
    for (const path of [`p/${p.slug}`, `p/${p.slug}/play`]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
    }
    for (const c of chaptersOf(p)) {
      await page.goto(`p/${p.slug}/lesson?chapter=${c.id}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow, `${p.slug} / ${c.id}`).toBeLessThanOrEqual(0);
    }
  }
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
  await expect(page.getByText("Graphs · When to use it")).toBeVisible();
  await page.locator(".choice").filter({ hasNotText: /^Graphs$/ }).first().click(); // any wrong one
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

test("the full lesson says why the fast way is correct, and what interviewers ask next", async ({ page }) => {
  await page.goto("p/two-sum/lesson?chapter=compare");
  await expect(page.getByRole("heading", { name: "Interviewers ask next" })).toBeVisible();
  await page.goto("p/two-sum/lesson");
  const chapters = page.getByRole("heading", { name: "Why it’s correct" });
  // The correctness section sits after the fast approach's run; walk the chapters until it appears.
  for (let i = 0; i < 6 && !(await chapters.isVisible()); i++) await page.locator(".next-chapter").first().click();
  await expect(chapters).toBeVisible();
  await expect(page.getByText("seen holds every number at indices 0 to i − 1")).toBeVisible();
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
