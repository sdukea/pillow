import { expect, type Page, test } from "@playwright/test";
import { PROBLEMS } from "../src/content/problems";
import { toSlide } from "./helpers";

// Problems as slideshows (ADR 0020): one screen that never scrolls, one aha per slide, and a few
// questions to tap and ask on every slide.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("pillow.speed", "40"); } catch { /* storage may be unavailable */ } });
});

const evidence = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("pillow.evidence") ?? "[]") as { task: string; correct?: boolean; misconception?: string; concepts: string[] }[]);
const noScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1);

test("every problem is seven slides that never scroll, each with questions that answer @phone", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  for (const p of PROBLEMS.filter((x) => x.lesson)) {
    await page.goto(`p/${p.slug}`);
    for (let n = 1; n <= 7; n++) {
      await expect(page.getByRole("list", { name: `Slide ${n} of 7` }), `${p.slug} slide ${n}`).toBeVisible();
      expect(await noScroll(page), `${p.slug} slide ${n} scrolls`).toBe(true);
      const chips = page.locator(".ss-chip").filter({ hasNotText: /↗/ });
      const q = (await chips.first().innerText()).trim();
      await chips.first().click();
      await expect(page.locator(".ss-answer-q")).toHaveText(q);
      await expect(page.locator(".ss-answer-a")).not.toBeEmpty();
      expect(await noScroll(page), `${p.slug} slide ${n} scrolls with an answer open`).toBe(true);
      if (n < 7) await toSlide(page, n + 1);
    }
    await expect(page.getByRole("button", { name: "Answer First" })).toBeVisible(); // the twin's questions come before Done
  }
  expect(errors).toEqual([]);
});

test("the aha slide asks before it tells: a wrong answer explains itself, names the misconception, and reaches the map", async ({ page }) => {
  await page.goto("p/two-sum");
  await toSlide(page, 3);
  await expect(page.getByText("The trick")).toHaveCount(0);
  await page.getByRole("button", { name: "A hash map wouldn’t help: it has to check all its keys too." }).click();
  await expect(page.locator(".ss-reply")).toContainText("Not quite.");
  await expect(page.getByLabel("The trick")).toBeVisible();
  const log = await evidence(page);
  expect(log).toContainEqual(expect.objectContaining({ task: "reason", correct: false, misconception: "lookup-scans" }));
  await page.goto("map");
  await expect(page.locator(".next-row")).toContainText("Fix");
  await page.getByRole("button", { name: /^O\(1\) lookup \(Needs work\)/ }).click();
  await expect(page.locator(".concept")).toContainText("looking something up in a hash map means scanning every key");
});

test("a run plays on its slide, steps on request, and counts as watched, never as understood @phone", async ({ page }) => {
  await page.goto("p/binary-search");
  await toSlide(page, 2);
  // Its question comes first (how many numbers it will check); answer it, then step through.
  await page.locator(".run-ask .choice").first().click({ timeout: 30_000 });
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  const count = page.locator(".step-count");
  const before = await count.innerText();
  await page.getByRole("button", { name: "Step forward" }).click();
  await expect(count).not.toHaveText(before);
  await page.getByRole("button", { name: "Play" }).click();
  // When the run ends, the slide moves on to how its work grows.
  await expect(page.getByRole("button", { name: "Watch it run again" })).toBeVisible({ timeout: 30_000 });
  const log = await evidence(page);
  expect(log.some((e) => e.task === "exposure")).toBe(true);
  expect(log.filter((e) => e.task === "exposure").every((e) => e.correct === undefined)).toBe(true);
});

test("write it yourself on a slide: a wrong solution shows the failing case; a right one is checked for speed @phone", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("p/two-sum");
  await toSlide(page, 5);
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

test("try it first: tap the pair by hand, then say how; never graded, and Next isn't held back @phone", async ({ page }) => {
  await page.goto("p/two-sum");
  await expect(page.locator(".ss-nav .btn-filled")).toHaveText("Next"); // it never blocks
  await expect(page.getByText("Find the pair by hand: tap two numbers that add up to 9.")).toBeVisible();
  await page.getByRole("button", { name: "2", exact: true }).click();
  await page.getByRole("button", { name: "7", exact: true }).click();
  await expect(page.locator(".ss-tf-reveal")).toHaveText("That’s it. 2 + 7 = 9.");
  await page.getByRole("button", { name: "I tried pairs one by one" }).click();
  await expect(page.locator(".ss-tf-next")).toBeVisible();
  expect(await noScroll(page)).toBe(true);
  expect(await evidence(page)).toEqual([]); // nothing graded
});

test("say it back: one sentence, shown next to the trick, self-rated and kept on the shelf card @phone", async ({ page }) => {
  await page.goto("p/two-sum");
  await toSlide(page, 6);
  await expect(page.locator(".ss-nav .btn-filled")).toHaveText("Next"); // self-rated, so it never blocks
  await page.getByLabel("Your explanation, in one sentence").fill("Instead of trying every partner, I remember what I've seen and look up the one I need.");
  await page.getByRole("button", { name: "Compare with the trick" }).click();
  await expect(page.locator(".ss-say-trick")).toContainText("Remember each number you pass");
  await page.getByRole("button", { name: "Same idea" }).click();
  await expect(page.getByText("Spot it when")).toBeVisible();
  expect(await noScroll(page)).toBe(true);
  const words = await page.evaluate(() => JSON.parse(localStorage.getItem("pillow.words") ?? "{}"));
  expect(words["two-sum"]).toMatchObject({ explanation: expect.stringContaining("look up the one I need"), rating: "same" });
  // Finishing the lesson (reaching the twin) puts its card on the shelf, in their words.
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("list", { name: "Slide 7 of 7" })).toBeVisible();
  await page.goto("pillow");
  await expect(page.locator(".yp-card")).toContainText("In your words: Instead of trying every partner");
});

test("the twin: a problem never seen, its technique and its key line, as transfer evidence; Done goes home @phone", async ({ page }) => {
  await page.goto("p/two-sum");
  await toSlide(page, 7);
  await expect(page.locator(".ss-twin-statement")).toHaveText(/say whether any value appears more than once/);
  await expect(page.locator(".ss-nav .btn-filled")).toHaveText("Answer First"); // its questions come first
  await expect(page.locator(".ss-nav .btn-filled")).toBeDisabled();
  await page.getByRole("button", { name: "Hash sets", exact: true }).click();
  await expect(page.locator(".ss-reply")).toContainText("Yes.");
  await page.getByRole("button", { name: "if x in seen: return True" }).click();
  await expect(page.getByRole("button", { name: "if x in seen: return True" })).toHaveClass(/\bright\b/);
  await expect(page.getByRole("button", { name: "if target - x in seen:" })).toHaveClass(/\bdim\b/);
  await expect(page.locator(".ss-twin-after")).toContainText("Two Sum is on your shelf");
  expect(await noScroll(page)).toBe(true);
  const log = await evidence(page);
  expect(log).toContainEqual(expect.objectContaining({ task: "drill", problem: "contains-duplicate", correct: true }));
  expect(log).toContainEqual(expect.objectContaining({ task: "recall", problem: "contains-duplicate", correct: true }));
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.locator(".welcome")).toBeVisible();
});

test("arrow keys move between slides", async ({ page }) => {
  await page.goto("p/two-sum");
  await expect(page.getByRole("list", { name: "Slide 1 of 7" })).toBeVisible(); // loaded first
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("list", { name: "Slide 2 of 7" })).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("list", { name: "Slide 1 of 7" })).toBeVisible();
});

test("the hidden stats page measures understanding, drop-off and guessing, from this browser only", async ({ page }) => {
  await page.goto("p/two-sum");
  await toSlide(page, 3);
  await page.getByRole("button", { name: "Scan back through the numbers you’ve passed." }).click();
  const log = await page.evaluate(() => JSON.parse(localStorage.getItem("pillow.evidence") ?? "[]"));
  expect(typeof log.at(-1).ms).toBe("number");
  await page.goto("stats");
  await expect(page.getByRole("heading", { name: "Understanding rate" })).toBeVisible();
  await expect(page.getByRole("row", { name: /Two Sum/ })).toContainText("0 of");
  await expect(page.getByText(/of 1 visits reached the last slide/)).toBeVisible();
  await expect(page.getByRole("row", { name: /^aha/ })).toContainText("1");
  await expect(page.locator(".stats-big")).toContainText(/of \d+/);
});

test("a run stops at a question about meaning; a wrong answer waits on its explanation until Continue @phone", async ({ page }) => {
  await page.goto("p/two-sum");
  await toSlide(page, 4);
  await expect(page.locator(".run-ask-q")).toHaveText("8 is next. What does it look up, and is it there?", { timeout: 30_000 });
  await expect(page.getByRole("button", { name: "Step forward" })).toHaveCount(0); // can't step past it
  await page.getByRole("button", { name: "It looks up 1. Yes: 1 is in the map" }).click();
  await expect(page.locator(".run-why")).toContainText("Not quite. 8 needs a partner of 9 − 8 = 1");
  await page.waitForTimeout(1500);
  await expect(page.locator(".run-why")).toBeVisible(); // still waiting: it doesn't flash past
  const log = await evidence(page);
  expect(log.at(-1)).toMatchObject({ task: "predict", correct: false, concepts: ["complement", "hash-lookup"] });
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.locator(".run-say")).toBeVisible();
  // Its cost, against the obvious way's: what the compare slide used to say, in one line.
  await expect(page.locator(".run-cost")).toHaveText("O(n) time · O(n) extra space, against O(n²) time the obvious way");
});

test("the obvious way runs, then asks how its work grows, and answers in Big-O for time and space", async ({ page }) => {
  await page.goto("p/two-sum");
  await toSlide(page, 2);
  await expect(page.locator(".run-cost")).toHaveCount(0); // the slow run doesn't give the growth answer away
  await page.locator(".run-ask .choice").first().click({ timeout: 30_000 });
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.locator(".ss-nav .btn-filled")).toHaveText("Answer First"); // the growth question is still to come
  await expect(page.getByRole("button", { name: /four times as many/i })).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(".ss-bar")).toHaveCount(0);
  await page.getByRole("button", { name: /four times as many/i }).click();
  await expect(page.locator(".ss-reply")).toContainText("→ O(n²) time · O(1) extra space");
  await expect(page.locator(".ss-bar")).toHaveCount(5);
  await expect(page.locator(".ss-nav .btn-filled")).toHaveText("Next");
});

test("the slow run sums up its repeated passes, and can show every step", async ({ page }) => {
  await page.goto("p/two-sum");
  await toSlide(page, 2);
  await page.getByRole("button", { name: /^15: every pair once/ }).click({ timeout: 30_000 });
  await page.getByRole("button", { name: "Continue" }).click();
  // Step by hand (at test speed a summary passes in a blink); a summary stays up while paused.
  await page.getByRole("button", { name: "Pause" }).click();
  for (let k = 0; k < 30 && !(await page.locator(".run-summary").isVisible()); k++) await page.getByRole("button", { name: "Step forward" }).click();
  await expect(page.locator(".run-summary")).toHaveText("…3 more numbers try their partners too (24 steps)…");
  await page.getByRole("button", { name: "Show every step" }).click();
  await expect(page.locator(".run-summary")).toHaveCount(0);
});

test("a hash lookup is shown, not asserted: key, hash % size, bucket", async ({ page }) => {
  await page.goto("p/two-sum");
  await toSlide(page, 4);
  await page.getByRole("button", { name: "How can a lookup take one step?" }).click();
  await expect(page.getByLabel("How 11 finds its bucket")).toContainText("hash(11) % 8 = 3");
  expect(await noScroll(page)).toBe(true);
});

test("the first slide says what it builds on without giving the trick away; the last recaps what it taught", async ({ page }) => {
  await page.goto("p/two-sum");
  await expect(page.locator(".ss-builds")).toHaveText(/^Builds on: /);
  await expect(page.locator(".ss-builds")).not.toContainText("Complement lookup");
  await toSlide(page, 6);
  await page.getByRole("button", { name: "Skip: show me the trick" }).click();
  await expect(page.locator(".ss-learned")).toContainText("Complement lookup");
});

test("question slides can't be skipped: Next, the dots and the arrow keys stop until it's answered", async ({ page }) => {
  await page.goto("p/two-sum");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("list", { name: "Slide 2 of 7" })).toBeVisible();
  const next = page.locator(".ss-nav .btn-filled");
  await expect(next).toHaveText("Answer First");
  await expect(next).toBeDisabled();
  await expect(page.getByRole("button", { name: /^Slide 4:/ })).toBeDisabled();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("list", { name: "Slide 2 of 7" })).toBeVisible();
  await page.locator(".run-ask .choice").first().click({ timeout: 30_000 });
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /four times as many/i }).click({ timeout: 30_000 });
  await expect(next).toHaveText("Next");
  await expect(next).toBeEnabled();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("list", { name: "Slide 1 of 7" })).toBeVisible(); // back always works
});

test("after the aha, the student writes the key line: equivalent forms pass, misses get a hint, then the answer @phone", async ({ page }) => {
  await page.goto("p/two-sum");
  await toSlide(page, 3);
  await page.getByRole("button", { name: "Remember every number you pass in a hash map, and look the partner up." }).click();
  await expect(page.locator(".ss-nav .btn-filled")).toBeDisabled(); // the key line is still to write
  const input = page.getByLabel("Now write it: the partner that x needs.");
  await input.fill("x - target");
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.locator(".ss-keyline-fb")).toHaveText("Not yet. x and its partner must add up to target.");
  await input.fill("-x + target");
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.locator(".ss-keyline.done")).toContainText("Right.");
  await expect(page.locator(".ss-nav .btn-filled")).toHaveText("Next");
  expect(await noScroll(page)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const log = await evidence(page);
  expect(log.at(-1)).toMatchObject({ task: "reconstruct", correct: true, concepts: ["complement"] });
});

test("Which trick? in Today: the statement alone, then why and the trick, and it counts as evidence; old links land on Today @phone", async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    // One review due, so there's a session, which ends with Which trick? items.
    localStorage.setItem("pillow.evidence", JSON.stringify([{ at: Date.now() - 20 * 86_400_000, task: "recall", problem: "review", concepts: ["graphs"], correct: true, detail: "seed" }]));
  });
  await page.goto("drill");
  await expect(page).toHaveURL(/\/today$/);
  await page.locator(".choice").first().click();
  await page.getByRole("button", { name: "Continue" }).click();
  let k = 0;
  while (await page.locator(".map-sub").innerText().then((t) => t.includes("Which trick?"))) {
    await expect(page.getByText("This was")).toHaveCount(0); // the title can name the trick: hidden until answered
    await page.locator(".ss-options .choice").first().click();
    await expect(page.locator(".pl-explain")).toContainText("Reach for it when:");
    await expect(page.locator(".drill-links")).toContainText("This was");
    await page.getByRole("button", { name: /^(Next|Finish)$/ }).click();
    k++;
  }
  const drills = await evidence(page).then((log) => log.filter((e) => e.task === "drill"));
  expect(drills).toHaveLength(k);
  expect(new Set(drills.map((e) => (e as { problem?: string }).problem)).size).toBe(k);
});

test("Your path names the week until a pattern is met, then shows readiness; Concepts are ordered by week", async ({ page }) => {
  await page.addInitScript((n) => localStorage.setItem("pillow.notes", n), JSON.stringify([{ slug: "two-sum", title: "Two Sum", trick: "Remember each number you pass. Then ask: is my partner already here?", recognize: "A pair that adds up to a target? Look up the partner.", pattern: "Complement lookup", savedAt: 0, recalls: 0 }]));
  await page.goto("pillow");
  await expect(page.locator(".yp-ready")).toHaveText("Week 1: arrays and hashing");
  await page.getByRole("button", { name: "Concepts", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Concepts", level: 1 })).toBeVisible();
  await expect(page.locator(".cl-group h2").first()).toContainText("Week 1: Arrays and hashing");
  await page.locator(".cl-row").first().click();
  await expect(page.locator(".concept")).toBeVisible(); // its reference card opens
  // Once a pattern is understood (clean answers from different tasks, hours apart), readiness appears.
  await page.evaluate(() => {
    const H = 3_600_000, now = Date.now();
    const e = (at: number, task: string) => ({ at: now - at * H, task, problem: "two-sum", concepts: ["hash-map"], correct: true, detail: "seed" });
    localStorage.setItem("pillow.evidence", JSON.stringify([e(30, "predict"), e(20, "recall"), e(19, "implement")]));
  });
  await page.goto("pillow");
  await expect(page.locator(".yp-ready")).toHaveText(/^1 of \d+ patterns · week 1 of 16$/);
});

test("the editor keeps up with fast typing: Enter, indentation and all", async ({ page }) => {
  await page.goto("p/two-sum");
  await toSlide(page, 5);
  const editor = page.getByLabel("Your solution, in Python");
  await editor.fill("");
  await editor.focus();
  // Typed with no delay, as a fast typist would; Enter auto-indents, so no leading spaces are typed.
  await page.keyboard.type("def two_sum(nums, target):\nseen = {}\nfor i, x in enumerate(nums):\nif target - x in seen:\nreturn [seen[target - x], i]\n", { delay: 0 });
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.type("seen[x] = i", { delay: 0 });
  await expect(editor).toHaveValue("def two_sum(nums, target):\n    seen = {}\n    for i, x in enumerate(nums):\n        if target - x in seen:\n            return [seen[target - x], i]\n        seen[x] = i");
});

test("Your turn can't be skipped: Run is the main action, and not writing it opens the ordering version instead", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("p/binary-search");
  await toSlide(page, 5);
  await expect(page.locator(".ss-nav .btn-filled")).toBeDisabled();
  await page.getByRole("button", { name: "Not ready to write it? Put the lines in order" }).click();
  const skip = (await evidence(page)).at(-1);
  expect(skip).toMatchObject({ task: "implement" });
  expect(skip!.correct).toBeUndefined(); // recorded, but not counted as a wrong answer
  // Put the lines in order, using the reference to know the right order.
  const pool = page.locator(".parsons-pool .parsons-line");
  const source = ["def search(nums, target):", "lo, hi = 0, len(nums) - 1", "while lo <= hi:", "mid = (lo + hi) // 2", "if nums[mid] == target:", "return mid", "if nums[mid] < target:", "lo = mid + 1", "else:", "hi = mid - 1", "return -1"];
  for (const line of source) await pool.filter({ hasText: new RegExp(`^${line.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`) }).first().click();
  await expect(page.locator(".ss-verdict.right")).toContainText("That’s the solution, line by line");
  await expect(page.locator(".ss-nav .btn-filled")).toHaveText("Next");
});

test("a failing solution names the likely bug", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("p/two-sum");
  await toSlide(page, 5);
  await page.getByLabel("Your solution, in Python").fill("def two_sum(nums, target):\n    seen = {}\n    for i, x in enumerate(nums):\n        seen[x] = i\n        if target - x in seen:\n            return [seen[target - x], i]\n    return []\n");
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.locator(".ss-diagnosis")).toContainText("so it found itself", { timeout: 60_000 });
});

test("a problem without a lesson is never a dead end: search finds it, it asks which trick, then shows the closest lesson @phone", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Search problems" }).click();
  await page.getByRole("combobox").fill("group anagrams");
  await page.getByRole("option", { name: /Group Anagrams/ }).click();
  await expect(page).toHaveURL(/\/p\/group-anagrams$/);
  await expect(page.locator(".planned-reveal")).toHaveCount(0); // the trick waits for an answer
  await page.getByRole("button", { name: "Hash maps", exact: true }).click();
  await expect(page.locator(".planned-reveal")).toContainText("Spot it when:");
  // The trick is the insight in a sentence, with the technique named under it.
  await expect(page.locator(".planned-trick")).toContainText("a key that anagrams share");
  await expect(page.locator(".planned-reveal")).toContainText("Technique: Hash maps");
  await page.getByRole("button", { name: /Learn it Two Sum/ }).click();
  await expect(page).toHaveURL(/\/p\/two-sum$/);
});

test("a roadmap problem with no statement yet still shows its technique, how to spot it, and LeetCode", async ({ page }) => {
  await page.goto("p/palindrome-number");
  await expect(page.getByRole("heading", { name: "Palindrome Number" })).toBeVisible();
  // No trick written yet, so it says "technique", not "trick", rather than pass a name off as the insight.
  await expect(page.locator(".planned-label")).toHaveText("The technique");
  await expect(page.locator(".planned-reveal")).toContainText("Spot it when:");
  await expect(page.getByRole("link", { name: /on LeetCode/ })).toHaveAttribute("href", "https://leetcode.com/problems/palindrome-number/");
});

test("old playground and lesson links open the slideshow", async ({ page }) => {
  for (const old of ["p/two-sum/play", "p/two-sum/lesson?chapter=hash-map"]) {
    await page.goto(old);
    await expect(page).toHaveURL(/\/p\/two-sum$/);
    await expect(page.locator(".slideshow")).toBeVisible();
  }
});
