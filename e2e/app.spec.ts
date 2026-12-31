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

test("a first visit is a calm welcome: one sentence, one button to try a problem, and search out of the way @phone", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Pillow", level: 1 })).toBeVisible();
  await expect(page.getByText("Understand interview problems, one idea at a time.")).toBeVisible();
  await expect(page.getByRole("combobox")).toHaveCount(0); // search waits in the corner
  // None of the dashboard yet: no Today, shelf or 16-week path to take in before doing anything.
  await expect(page.getByRole("heading", { name: "Your shelf" })).toHaveCount(0);
  await expect(page.locator(".yp-weeks")).toHaveCount(0);
  await page.getByRole("button", { name: "Try your first problem" }).click();
  await expect(page).toHaveURL(/\/p\/two-sum$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("add up to a target");
  // Having started (an answer on the slow run), home offers to carry on.
  await toSlide(page, 3);
  await page.goto("./");
  await expect(page.getByRole("button", { name: "Continue Two Sum" })).toBeVisible();
});

test("home shows the level found, and offers something new beside today's reviews", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("pillow.placement", JSON.stringify({ at: 1, placed: 4 }));
    localStorage.setItem("pillow.evidence", JSON.stringify([1, 2, 3].map((week) => ({ at: Date.now(), task: "diagnostic", problem: "diagnostic", week, facet: "recognition", concepts: ["arrays"], correct: true, detail: "x" }))));
  });
  await page.goto("./");
  await expect(page.getByText("Week 4: stacks")).toBeVisible();
  await expect(page.getByRole("heading", { name: "You’re ready to start" })).toBeVisible();
  await page.getByRole("button", { name: "Start my first lesson" }).click();
  await expect(page).toHaveURL(/\/p\/valid-parentheses$/);
  // A lesson finished, and a review due: both are one tap away.
  await page.addInitScript((n) => {
    localStorage.setItem("pillow.notes", n);
    localStorage.setItem("pillow.evidence", JSON.stringify([{ at: Date.now() - 20 * 86_400_000, task: "recall", problem: "review", concepts: ["graphs"], correct: true, detail: "x" }]));
  }, JSON.stringify([{ slug: "two-sum", title: "Two Sum", trick: "t", recognize: "r", pattern: "p", savedAt: 0, recalls: 0 }]));
  await page.goto("./");
  await expect(page.getByRole("button", { name: "Start today’s session" })).toBeVisible();
  await page.getByRole("button", { name: "Learn something new Next problem" }).click();
  await expect(page).toHaveURL(/\/p\//);
});

test("a new student is greeted with a puzzle: two pillows that make 10, then the lesson of what they did; nothing is graded @phone", async ({ page }) => {
  await page.goto("./");
  const say = page.locator(".puzzle-say");
  const button = page.locator(".welcome-start");
  const before = await button.boundingBox();
  await page.getByRole("button", { name: "8", exact: true }).click();
  await page.getByRole("button", { name: "5", exact: true }).click();
  await expect(say).toHaveText("8 and 5 make 13. Try another two.");
  await page.getByRole("button", { name: "6", exact: true }).click();
  await page.getByRole("button", { name: "4", exact: true }).click();
  await expect(page.getByRole("heading", { name: "You did it" })).toBeVisible();
  await expect(say).toContainText("That was a real interview problem.");
  expect((await button.boundingBox())!.y).toBeCloseTo(before!.y, 0); // answers never move the button
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem("pillow.evidence"))).toBeNull();
  await page.getByRole("button", { name: "Learn the trick" }).click();
  await expect(page).toHaveURL(/\/p\/two-sum\?warm=1$/);
  // They did it by hand already, so the lesson doesn't ask again: it goes straight to how.
  await expect(page.locator(".ss-tf-reveal")).toHaveText("Same idea. 2 + 7 = 9.");
  await page.getByRole("button", { name: "I tried pairs one by one" }).click();
  await expect(page.locator(".ss-tf-next")).toBeVisible();
});

test("a returning student gets the same calm home, with their next step, and Your Pillow one link away @phone", async ({ page }) => {
  await page.addInitScript((n) => localStorage.setItem("pillow.notes", n), JSON.stringify([{ slug: "two-sum", title: "Two Sum", trick: "Remember each number you pass. Then ask: is my partner already here?", recognize: "A pair that adds up to a target? Look up the partner.", pattern: "Complement lookup", savedAt: 0, recalls: 0 }]));
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Pillow", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next problem" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your shelf" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  // One column: the main button and the two under it share their outer edges.
  const [main, first, last] = await Promise.all([page.locator(".welcome-start"), page.locator(".way").first(), page.locator(".way").last()].map((l) => l.boundingBox()));
  await expect(page.getByText("Week 1: arrays and hashing")).toBeVisible(); // their level
  expect(first!.x).toBeCloseTo(main!.x, 0);
  expect(last!.x + last!.width).toBeCloseTo(main!.x + main!.width, 0);
  await expect(page.locator(".puzzle")).toHaveCount(0);
  await page.getByRole("button", { name: "1 lesson learned Your Pillow" }).click();
  await expect(page).toHaveURL(/\/pillow$/);
  await expect(page.getByRole("heading", { name: "Your Pillow", level: 1 })).toBeVisible();
  await expect(page.locator(".yp-today")).toContainText("Next:");
  await expect(page.locator(".yp-card")).toContainText("Two Sum");
  await expect(page.locator(".yp-ready")).toHaveText("Week 1: arrays and hashing");
  const week1 = page.locator(".yp-week.now");
  await expect(week1.locator(".yp-checkpoints li").first()).toBeVisible(); // its patterns, as checkpoints
  await expect(week1.locator(".yp-problem").filter({ hasText: "Two Sum" })).toContainText("Learned");
  await page.locator(".yp-card").click();
  await expect(page).toHaveURL(/\/p\/two-sum\/recap$/);
  await expect(page.locator(".recap-trick")).toBeVisible();
});

test("search makes no false promise: an unknown problem says so, and Explain needs the server", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Search problems" }).click();
  await expect(page.getByRole("combobox")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("combobox")).toHaveCount(0);
  await page.getByRole("button", { name: "Search problems" }).click();
  await page.getByRole("combobox").fill("Quantum Teleport Frobnicator");
  await expect(page.getByText("No lesson for that yet.")).toBeVisible();
  await page.getByRole("combobox").press("Enter");
  await expect(page).not.toHaveURL(/explain/); // nothing to open without a server
  await page.goto("explain?q=Merge%20Intervals");
  await expect(page.getByText("Explaining new problems needs Pillow’s server", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Choose a Ready Problem" }).click();
  await expect(page.locator(".welcome")).toBeVisible();
});

test("an unknown address says so and links home", async ({ page }) => {
  await page.goto("somewhere/else");
  await expect(page.getByRole("heading", { name: "Not Found" })).toBeVisible();
  await page.getByRole("link", { name: "Back to Pillow" }).click();
  await expect(page.locator(".welcome")).toBeVisible();
});

test("the roadmap starts at week 1, opens built lessons, and links planned problems to LeetCode @phone", async ({ page }) => {
  await page.goto("roadmap");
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
  await page.getByRole("button", { name: "I already know some" }).click();
  await page.getByRole("button", { name: "Take a quick check Find my level" }).click();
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
  await page.getByRole("button", { name: "Start your first problem" }).click();
  await expect(page).toHaveURL(/\/p\/longest-substring-without-repeating-characters$/);

  expect(errors).toEqual([]);
});

test("a beginner can stop the placement check at once, and starts at week 1", async ({ page }) => {
  await page.goto("placement");
  await page.getByRole("button", { name: "I haven’t learned this yet" }).click();
  await expect(page.getByRole("heading", { name: "Week 1: Arrays and hashing" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("pillow.evidence"))).toBeNull();
});

test("Today: a due review, then Which trick? items; a miss shows the refresher, and it's not due again straight away @phone", async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    const D = 86_400_000, now = Date.now();
    // Graphs, learnt 20 days ago and never reviewed: due. It has no lesson, so its review asks when to use it.
    localStorage.setItem("pillow.evidence", JSON.stringify([{ at: now - 20 * D, task: "recall", problem: "review", concepts: ["graphs"], correct: true, detail: "seed" }]));
    localStorage.setItem("pillow.notes", JSON.stringify([{ slug: "two-sum", title: "Two Sum", trick: "Remember each number you pass. Then ask: is my partner already here?", recognize: "A pair that adds up to a target? Look up the partner.", pattern: "Complement lookup", savedAt: 0, recalls: 0 }]));
  });
  // Something's due, so home's one button is today's session; Your Pillow's card says what's in it.
  await page.goto("pillow");
  await expect(page.locator(".yp-today")).toContainText("1 to review, and a few Which trick?");
  await page.goto("./");
  await page.getByRole("button", { name: "Start today’s session" }).click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.locator(".map-sub")).toHaveText(/^1 of \d+ · Review$/);
  // The concept's name is the answer here, so only the kind of question shows until it's answered.
  await expect(page.locator(".rv-kind")).toHaveText("When to use it");
  await page.locator(".choice").filter({ hasNotText: /^Graphs$/ }).first().click(); // any wrong one
  await expect(page.locator(".rv-kind")).toHaveText("Graphs · When to use it");
  await expect(page.getByText("Not this time. Here’s the refresher:")).toBeVisible();
  await expect(page.locator(".rv-refresh .facts li").first()).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  // Then two or three Which trick? items from week 1.
  let drills = 0;
  while (await page.locator(".map-sub").innerText().then((t) => t.includes("Which trick?"))) {
    await page.locator(".ss-options .choice").first().click();
    await page.getByRole("button", { name: /^(Next|Finish)$/ }).click();
    drills++;
  }
  expect(drills).toBeGreaterThanOrEqual(2);
  expect(drills).toBeLessThanOrEqual(3);
  await expect(page.getByRole("heading", { name: /^\d+ of \d+ right$/ })).toBeVisible();
  await expect(page.locator(".rv-history li")).toContainText("Graphs");
  const recorded = await page.evaluate(() => JSON.parse(localStorage.getItem("pillow.evidence")!).filter((e: { review?: boolean }) => e.review));
  expect(recorded).toHaveLength(1);
  expect(recorded[0]).toMatchObject({ task: "recall", problem: "review", concepts: ["graphs"], correct: false });
  // Answered just now, so nothing is due: Today points to the next lesson instead.
  await page.locator(".pl-actions").getByRole("button", { name: "Back to Your Pillow" }).click();
  await expect(page.locator(".yp-today")).toContainText("Next:");
  expect(errors).toEqual([]);
});

test("a mock interview on an unseen problem: five stages, hidden tests, then a report that becomes evidence @phone", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  // Three finished lessons, three patterns: the interview is unlocked (Brief 2, D).
  await page.addInitScript(() => {
    const n = (slug: string, title: string) => ({ slug, title, trick: "t", recognize: "r", pattern: "p", savedAt: 0, recalls: 0 });
    localStorage.setItem("pillow.notes", JSON.stringify([n("two-sum", "Two Sum"), n("valid-parentheses", "Valid Parentheses"), n("binary-search", "Binary Search")]));
  });
  await page.goto("interview");
  await page.getByRole("button", { name: "Start the Interview" }).click();
  await expect(page.getByText("Given a list of integers")).toBeVisible();
  // The first question is the student's own, typed before the checklist.
  await page.getByLabel("What’s the first question you’d ask the interviewer?").fill("Can the list be empty?");
  await page.getByRole("button", { name: "Ask it" }).click();
  await expect(page.getByText("You asked: “Can the list be empty?”")).toBeVisible();
  // Clarify: the three that matter.
  for (const q of ["Is the list sorted?", "How long can the list be?", "Can the list be empty?"]) await page.getByText(q, { exact: true }).click();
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
  // The report: three lines first, the full breakdown one tap away.
  await expect(page.getByRole("heading", { name: "Passed" })).toBeVisible();
  await expect(page.locator(".iv-summary")).toContainText("Went well");
  await expect(page.locator(".iv-summary")).toContainText("Nothing this time");
  await page.getByText("The full report").click();
  await expect(page.getByText("Your first question: “Can the list be empty?”")).toBeVisible();
  await expect(page.locator(".iv-row.pass")).toHaveCount(5);
  await expect(page.locator(".iv-why").getByText(/All \d+ tests pass, and it grows like O\(n\)/)).toBeVisible();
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
  // Three finished lessons, three patterns: the interview is unlocked (Brief 2, D).
  await page.addInitScript(() => {
    const n = (slug: string, title: string) => ({ slug, title, trick: "t", recognize: "r", pattern: "p", savedAt: 0, recalls: 0 });
    localStorage.setItem("pillow.notes", JSON.stringify([n("two-sum", "Two Sum"), n("valid-parentheses", "Valid Parentheses"), n("binary-search", "Binary Search")]));
  });
  await page.goto("interview");
  await page.getByRole("button", { name: "Start the Interview" }).click();
  // The first question is the student's own, typed before the checklist.
  await page.getByLabel("What’s the first question you’d ask the interviewer?").fill("Can the list be empty?");
  await page.getByRole("button", { name: "Ask it" }).click();
  await expect(page.getByText("You asked: “Can the list be empty?”")).toBeVisible();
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
  // Three lines: what went well, the one thing to fix, and a button that adds it to Today.
  await expect(page.locator(".iv-summary")).toContainText("To fix Clarify:");
  await page.getByRole("button", { name: "Add O(1) lookup to Today" }).click();
  await expect(page.getByRole("button", { name: "Added to Today: O(1) lookup" })).toBeDisabled();
  await page.getByText("The full report").click();
  // Missed: clarify, the code, the follow-up. Partly: an approach that works but isn't optimal, and a
  // cost that matches it though there was no working code to measure.
  await expect(page.locator(".iv-row.miss")).toHaveCount(3);
  await expect(page.locator(".iv-row.partial")).toHaveCount(2);
  await expect(page.getByText("That matches the approach you chose, but there was no working code to measure.")).toBeVisible();
  await expect(page.locator(".iv-why").getByText(/None of your questions would change the solution/)).toBeVisible();
  // It's waiting in Today, first.
  await page.goto("./");
  await page.getByRole("button", { name: "Start today’s session" }).click();
  await expect(page.locator(".map-sub")).toHaveText(/^1 of \d+ · Fix$/);
});

test("the mock interview is earned: locked until three patterns, saying how close, with the next lesson @phone", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("pillow.notes", JSON.stringify([{ slug: "two-sum", title: "Two Sum", trick: "t", recognize: "r", pattern: "p", savedAt: 0, recalls: 0 }]));
  });
  await page.goto("interview");
  await expect(page.getByText("Locked: 1 of 3 patterns")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Learn 2 more patterns first" })).toBeVisible();
  await expect(page.getByText(/So far: Hash maps/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Start the Interview" })).toHaveCount(0);
  await page.getByRole("button", { name: /^Next lesson: / }).click();
  await expect(page).toHaveURL(/\/p\//);
});
