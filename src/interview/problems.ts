// Interview problems: unseen ones, without a lesson, each with a reference solution the student's
// code is checked against, written in our own words. Slugs are from the curriculum's source lists.
import type { GrowthClass } from "../../engine/analysis/growth";
import type { Arg } from "../../engine/tracer/types";
import type { ConceptId } from "../knowledge/concepts";
import type { Checkable } from "../solve/check";

/** Running times an answer can claim, cheapest first. */
export const TIMES = ["1", "log n", "n", "n log n", "n²", "2ⁿ", "n!"] as const;
export type Time = (typeof TIMES)[number];

export interface InterviewProblem extends Checkable {
  title: string;
  url: string;
  difficulty: "Easy" | "Medium" | "Hard";
  concepts: ConceptId[];
  /**
   * The pattern it relies on, as taught by a lesson (Brief 2, D): it's only offered once a finished
   * lesson has taught this concept, so the problem is unseen but the pattern is familiar.
   */
  pattern: ConceptId;
  /** The problem, restated in our own words. */
  statement: string;
  /** File in engine/tracer/fixtures, without .py. */
  solution: string;
  /** Clarifying questions a candidate could ask. `matters` marks those that change the solution. */
  clarify: { ask: string; matters: boolean; answer: string }[];
  /** Approaches to choose from. `best` marks what an interviewer accepts as optimal. */
  approaches: { name: string; time: Time; works: boolean; best?: boolean; why: string }[];
  /**
   * The least work any correct solution needs (e.g. "n" to read every number). A measurement below
   * it means the work is hidden inside single lines (set(), sorted()), which Pillow can't count.
   */
  lowerBound: GrowthClass;
  followUp: { ask: string; choices: { text: string; correct?: boolean; why: string }[] };
}

const v = (value: unknown): Arg => ({ kind: "value", value });
const url = (slug: string) => `https://leetcode.com/problems/${slug}/`;

export const INTERVIEWS: InterviewProblem[] = [
  {
    slug: "contains-duplicate", pattern: "hash-lookup", title: "Contains Duplicate", url: url("contains-duplicate"), difficulty: "Easy", concepts: ["hash-set", "hash-lookup"],
    statement: "Given a list of integers, return True if any value appears at least twice, and False if every value is different.",
    solution: "contains_duplicate", entry: "contains_duplicate", params: ["nums"],
    example: [v([1, 2, 3, 1])], exampleLabel: "nums = [1, 2, 3, 1] → True",
    edgeCases: [[v([1, 2, 3, 4])], [v([1])], [v([5, 5])]],
    inputs: [{ name: "nums", type: "int-list", min: 1, max: 12 }],
    growth: { sizes: [16, 32, 64, 128, 256], input: (n) => [v(Array.from({ length: n }, (_, i) => i))], target: "n" },
    lowerBound: "n",
    clarify: [
      { ask: "Is the list sorted?", matters: true, answer: "No, it can be in any order. (If it were sorted, comparing neighbours would be enough.)" },
      { ask: "How long can the list be?", matters: true, answer: "Up to 100,000 numbers, so comparing every pair would be far too slow." },
      { ask: "Can the list be empty?", matters: true, answer: "No: it always has at least one number." },
      { ask: "Should I print the answer or return it?", matters: false, answer: "Return it. It doesn’t change the approach." },
    ],
    approaches: [
      { name: "Compare every pair of numbers", time: "n²", works: true, why: "Correct, but about n²/2 comparisons: too slow for 100,000 numbers." },
      { name: "Sort, then compare neighbours", time: "n log n", works: true, why: "Correct, and needs no extra memory if sorted in place, but sorting costs O(n log n)." },
      { name: "Remember the values seen so far in a set", time: "n", works: true, best: true, why: "One pass, and each “seen it before?” check takes about one step." },
      { name: "Binary search for each value", time: "n log n", works: false, why: "Binary search needs sorted data, and finding a value doesn’t tell you if it appears twice." },
    ],
    followUp: {
      ask: "Now you may only use O(1) extra memory. What’s the fastest way?",
      choices: [
        { text: "Sort the list in place, then compare neighbours", correct: true, why: "Equal values end up side by side. O(n log n) time, no extra structure." },
        { text: "Keep using a set", why: "A set can hold up to n values: O(n) memory." },
        { text: "Compare every pair", why: "It uses O(1) memory, but O(n²) time. Sorting is faster." },
      ],
    },
  },
  {
    slug: "valid-anagram", pattern: "hash-map", title: "Valid Anagram", url: url("valid-anagram"), difficulty: "Easy", concepts: ["counting", "hash-map"],
    statement: "Given two strings, return True if one is a rearrangement of the other (the same letters, each the same number of times), and False otherwise.",
    solution: "valid_anagram", entry: "is_anagram", params: ["s", "t"],
    example: [v("anagram"), v("nagaram")], exampleLabel: "s = \"anagram\", t = \"nagaram\" → True",
    edgeCases: [[v("rat"), v("car")], [v("a"), v("ab")], [v("aab"), v("abb")]],
    inputs: [{ name: "s", type: "string", min: 1, max: 12 }, { name: "t", type: "string", min: 1, max: 12 }],
    growth: { sizes: [16, 32, 64, 128, 256], input: (n) => { const s = Array.from({ length: n }, (_, i) => "abcdefghij"[i % 10]).join(""); return [v(s), v([...s].reverse().join(""))]; }, target: "n" },
    lowerBound: "n",
    clarify: [
      { ask: "Are the strings only lowercase letters?", matters: true, answer: "Yes, a to z only. (Any character at all would need a map of counts rather than 26 slots.)" },
      { ask: "Can the two strings have different lengths?", matters: true, answer: "Yes. Then the answer is False straight away." },
      { ask: "How long can they be?", matters: true, answer: "Up to 50,000 characters: comparing letter against letter would be too slow." },
      { ask: "Should I print the answer or return it?", matters: false, answer: "Return it. It doesn’t change the approach." },
    ],
    approaches: [
      { name: "For each letter of s, find it in t and cross it out", time: "n²", works: true, why: "Correct, but each search scans t: about n² steps." },
      { name: "Sort both strings and compare them", time: "n log n", works: true, why: "Correct and short, but sorting costs O(n log n)." },
      { name: "Count each letter in s, then count down for t", time: "n", works: true, best: true, why: "One pass over each string, and every count update takes about one step." },
      { name: "Check that both use the same set of letters", time: "n", works: false, why: "Sets ignore how many times a letter appears: “aab” and “abb” would wrongly match." },
    ],
    followUp: {
      ask: "What if the strings can contain any Unicode character?",
      choices: [
        { text: "Keep the counts in a hash map instead of 26 fixed slots", correct: true, why: "A map holds a count for any character that appears. Still O(n)." },
        { text: "Sorting no longer works, so it needs a new method", why: "Sorting still works; it's just slower. Counting adapts with a map." },
        { text: "Convert both strings to lowercase first", why: "That changes the problem and doesn't handle other characters." },
      ],
    },
  },
  {
    slug: "valid-palindrome", pattern: "two-pointers", title: "Valid Palindrome", url: url("valid-palindrome"), difficulty: "Easy", concepts: ["two-pointers", "strings"],
    statement: "Ignoring case and anything that isn't a letter or digit, return True if a string reads the same forwards and backwards, and False otherwise.",
    solution: "valid_palindrome", entry: "is_palindrome", params: ["s"],
    example: [v("A man, a plan, a canal: Panama")], exampleLabel: "s = \"A man, a plan, a canal: Panama\" → True",
    edgeCases: [[v("race a car")], [v(" ")], [v("0P")]],
    inputs: [{ name: "s", type: "string", min: 1, max: 32 }],
    growth: { sizes: [16, 32, 64, 128, 256], input: (n) => [v("a".repeat(n))], target: "n" },
    lowerBound: "n",
    clarify: [
      { ask: "Do upper and lower case count as the same letter?", matters: true, answer: "Yes: “A” and “a” match." },
      { ask: "Should spaces and punctuation be ignored?", matters: true, answer: "Yes. Only letters and digits count." },
      { ask: "What if there are no letters or digits at all?", matters: true, answer: "Then it reads the same both ways: return True." },
      { ask: "Should I print the answer or return it?", matters: false, answer: "Return it. It doesn’t change the approach." },
    ],
    approaches: [
      { name: "Build a cleaned-up copy, reverse it, and compare", time: "n", works: true, why: "Correct and O(n) time, but the copy takes O(n) extra memory." },
      { name: "Two pointers moving in from both ends, skipping anything else", time: "n", works: true, best: true, why: "One pass, no copy: O(n) time and O(1) extra memory." },
      { name: "Check that every letter appears an even number of times", time: "n", works: false, why: "That's about rearranging letters: “aabb” passes it but isn't a palindrome." },
    ],
    followUp: {
      ask: "Now you may delete at most one character. Can the string become a palindrome?",
      choices: [
        { text: "At the first mismatch, try skipping the left character or the right one", correct: true, why: "Only that spot can need a deletion, so check both ways once: still O(n)." },
        { text: "Try deleting each character in turn", why: "It works, but it's O(n²): n deletions, each with an O(n) check." },
        { text: "Count how often each letter appears", why: "Counts ignore order, which is the whole question." },
      ],
    },
  },
  {
    slug: "best-time-to-buy-and-sell-stock", pattern: "sliding-window", title: "Best Time to Buy and Sell Stock", url: url("best-time-to-buy-and-sell-stock"), difficulty: "Easy", concepts: ["sliding-window", "arrays"],
    statement: "Given a stock's price on each day, return the biggest profit from buying on one day and selling on a later day, or 0 if no trade makes money.",
    solution: "max_profit", entry: "max_profit", params: ["prices"],
    example: [v([7, 1, 5, 3, 6, 4])], exampleLabel: "prices = [7, 1, 5, 3, 6, 4] → 5 (buy at 1, sell at 6)",
    edgeCases: [[v([7, 6, 4, 3, 1])], [v([5])], [v([2, 4, 1])]],
    inputs: [{ name: "prices", type: "int-list", min: 1, max: 12 }],
    growth: { sizes: [16, 32, 64, 128, 256], input: (n) => [v(Array.from({ length: n }, (_, i) => (i * 7) % 23))], target: "n" },
    lowerBound: "n",
    clarify: [
      { ask: "Do I have to buy before I sell?", matters: true, answer: "Yes: you sell on a later day than you buy." },
      { ask: "What if the price only ever falls?", matters: true, answer: "Then don't trade: the answer is 0." },
      { ask: "How many days can there be?", matters: true, answer: "Up to 100,000: trying every pair of days would be far too slow." },
      { ask: "Are the prices whole numbers?", matters: false, answer: "Yes, but it doesn't change the approach." },
    ],
    approaches: [
      { name: "Try every buy day with every later sell day", time: "n²", works: true, why: "Correct, but about n²/2 pairs: too slow for 100,000 days." },
      { name: "Keep the lowest price so far; each day, check today's price minus it", time: "n", works: true, best: true, why: "One pass: the best sale today always pairs with the cheapest day before it." },
      { name: "Buy at the lowest price overall and sell at the highest", time: "n", works: false, why: "The highest price may come before the lowest one, and you can't sell before buying." },
      { name: "Sort the prices and subtract the smallest from the largest", time: "n log n", works: false, why: "Sorting loses the order of the days." },
    ],
    followUp: {
      ask: "Now you may buy and sell as many times as you like, holding one share at a time. What's the best profit?",
      choices: [
        { text: "Add up every rise from one day to the next", correct: true, why: "Every upward step can be captured by buying the day before: O(n)." },
        { text: "Still buy once at the lowest and sell once at the highest", why: "That misses profit from separate rises." },
        { text: "Try every possible set of trades", why: "It works, but there are exponentially many sets." },
      ],
    },
  },
  {
    slug: "daily-temperatures", pattern: "stack", title: "Daily Temperatures", url: url("daily-temperatures"), difficulty: "Medium", concepts: ["monotonic-stack", "stack"],
    statement: "Given daily temperatures, return for each day how many days you'd wait for a warmer one, or 0 if no warmer day comes.",
    solution: "daily_temperatures", entry: "daily_temperatures", params: ["temperatures"],
    example: [v([73, 74, 75, 71, 69, 72, 76, 73])], exampleLabel: "temperatures = [73, 74, 75, 71, 69, 72, 76, 73] → [1, 1, 4, 2, 1, 1, 0, 0]",
    edgeCases: [[v([30, 40, 50, 60])], [v([50, 40, 30])], [v([70, 70, 71])]],
    inputs: [{ name: "temperatures", type: "int-list", min: 1, max: 12 }],
    growth: { sizes: [16, 32, 64, 128, 256], input: (n) => [v([...Array.from({ length: n - 1 }, (_, i) => n - i), n + 1])], target: "n" },
    lowerBound: "n",
    clarify: [
      { ask: "If no warmer day ever comes, what's the answer for that day?", matters: true, answer: "0." },
      { ask: "Does an equal temperature count as warmer?", matters: true, answer: "No: it has to be strictly warmer." },
      { ask: "How many days can there be?", matters: true, answer: "Up to 100,000: scanning ahead from every day would be too slow." },
      { ask: "Are the temperatures in Fahrenheit?", matters: false, answer: "Yes, but the units don't change anything." },
    ],
    approaches: [
      { name: "For each day, scan forward until a warmer day", time: "n²", works: true, why: "Correct, but a long cooling stretch makes every day scan far: O(n²)." },
      { name: "Keep a stack of days still waiting for a warmer one", time: "n", works: true, best: true, why: "Each day is pushed once and popped once, when its warmer day arrives: O(n) in total." },
      { name: "Sort the days by temperature", time: "n log n", works: false, why: "Sorting loses which day comes after which." },
    ],
    followUp: {
      ask: "What if you wanted the wait for the next colder day instead?",
      choices: [
        { text: "The same stack, popping while the new day is colder", correct: true, why: "Flip the comparison; each day is still pushed and popped once." },
        { text: "Sort the temperatures in descending order", why: "Sorting still loses the order of the days." },
        { text: "It needs a different data structure", why: "The stack works the same way, with the comparison flipped." },
      ],
    },
  },
  {
    slug: "find-minimum-in-rotated-sorted-array", pattern: "binary-search", title: "Find Minimum in Rotated Sorted Array", url: url("find-minimum-in-rotated-sorted-array"), difficulty: "Medium", concepts: ["binary-search", "sorted-order"],
    statement: "A list of different numbers was sorted, then rotated at an unknown point (moved from the end to the front). Return its smallest value in O(log n) time.",
    solution: "find_min_rotated", entry: "find_min", params: ["nums"],
    example: [v([3, 4, 5, 1, 2])], exampleLabel: "nums = [3, 4, 5, 1, 2] → 1",
    edgeCases: [[v([4, 5, 6, 7, 0, 1, 2])], [v([11, 13, 15, 17])], [v([2, 1])], [v([1])]],
    inputs: [{ name: "nums", type: "int-list", min: 1, max: 6 }],
    precondition: "def valid(nums):\n    if len(set(nums)) != len(nums):\n        return False\n    drops = 0\n    for i in range(len(nums)):\n        if nums[i] > nums[(i + 1) % len(nums)]:\n            drops += 1\n    return drops <= 1\n",
    growth: { sizes: [16, 32, 64, 128, 256, 512], input: (n) => [v([...Array.from({ length: n - Math.floor(n / 3) }, (_, i) => Math.floor(n / 3) + i), ...Array.from({ length: Math.floor(n / 3) }, (_, i) => i)])], target: "log n" },
    lowerBound: "log n",
    clarify: [
      { ask: "Are all the numbers different?", matters: true, answer: "Yes. (With repeats, the worst case would be O(n).)" },
      { ask: "Was it sorted in increasing order before rotating?", matters: true, answer: "Yes." },
      { ask: "Does it have to be faster than checking every number?", matters: true, answer: "Yes: it must run in O(log n) time." },
      { ask: "May I change the list?", matters: false, answer: "You don't need to, so it doesn't matter." },
    ],
    approaches: [
      { name: "Check every number and keep the smallest", time: "n", works: true, why: "Correct, but O(n): the problem asks for O(log n)." },
      { name: "Binary search: compare the middle with the right end", time: "log n", works: true, best: true, why: "If the middle is bigger than the right end, the drop (and the minimum) is to its right; otherwise it's at the middle or to its left." },
      { name: "Return the first number", time: "1", works: false, why: "Only right if it wasn't rotated." },
    ],
    followUp: {
      ask: "What if the numbers can repeat?",
      choices: [
        { text: "When the middle equals the right end, move the right end in by one", correct: true, why: "You can't tell which side the drop is on, but dropping one copy is safe. Worst case O(n)." },
        { text: "Nothing changes", why: "With repeats, the middle can equal the right end and the comparison can't decide." },
        { text: "Sort the list first", why: "Sorting is O(n log n), slower than scanning." },
      ],
    },
  },
  {
    slug: "climbing-stairs", pattern: "dynamic-programming", title: "Climbing Stairs", url: url("climbing-stairs"), difficulty: "Easy", concepts: ["dynamic-programming", "memoization"],
    statement: "You climb a staircase of n steps, taking either 1 or 2 steps at a time. In how many different ways can you reach the top?",
    solution: "climbing_stairs", entry: "climb_stairs", params: ["n"],
    example: [v(3)], exampleLabel: "n = 3 → 3 (1+1+1, 1+2, 2+1)",
    edgeCases: [[v(1)], [v(2)], [v(10)]],
    inputs: [{ name: "n", type: "int", min: 1, max: 25 }],
    growth: { sizes: [16, 32, 64, 128, 256], input: (n) => [v(n)], target: "n" },
    lowerBound: "1",
    clarify: [
      { ask: "Does the order of steps matter? Is 1+2 different from 2+1?", matters: true, answer: "Yes: they’re different ways." },
      { ask: "How big can n be?", matters: true, answer: "Up to 45. Trying every sequence of moves (about 2ⁿ of them) would be far too slow." },
      { ask: "What’s the smallest n?", matters: true, answer: "n is at least 1." },
      { ask: "Can I take 3 steps at once?", matters: false, answer: "No, only 1 or 2, as stated." },
    ],
    approaches: [
      { name: "Plain recursion: ways(n) = ways(n − 1) + ways(n − 2)", time: "2ⁿ", works: true, why: "Correct, but it solves the same smaller staircases again and again: about 2ⁿ calls." },
      { name: "Build up from the bottom, remembering the last two answers", time: "n", works: true, best: true, why: "Each answer is the sum of the two before it, each computed once: O(n) time, O(1) memory." },
      { name: "Greedy: take 2 steps whenever you can", time: "n", works: false, why: "That finds one way to climb, not the number of ways." },
    ],
    followUp: {
      ask: "What if you could also take 3 steps at a time?",
      choices: [
        { text: "Add the answer three steps back too: ways(n) = ways(n − 1) + ways(n − 2) + ways(n − 3)", correct: true, why: "Your last move was 1, 2 or 3 steps, so add all three. Still O(n)." },
        { text: "Multiply the old answer by 3", why: "The ways don’t scale like that: count by last move instead." },
        { text: "It needs a completely different method", why: "Same idea, one more term." },
      ],
    },
  },
  {
    slug: "unique-paths", pattern: "dp-2d", title: "Unique Paths", url: url("unique-paths"), difficulty: "Medium", concepts: ["dp-2d", "grid"],
    statement: "A robot starts in the top-left corner of an m × n grid and can only move right or down. How many different paths lead to the bottom-right corner?",
    solution: "unique_paths", entry: "unique_paths", params: ["m", "n"],
    example: [v(3), v(7)], exampleLabel: "m = 3, n = 7 → 28",
    edgeCases: [[v(1), v(1)], [v(3), v(2)], [v(1), v(5)]],
    inputs: [{ name: "m", type: "int", min: 1, max: 9 }, { name: "n", type: "int", min: 1, max: 9 }],
    growth: { sizes: [4, 8, 16, 32, 64], input: (n) => [v(n), v(n)], target: "n²" },
    lowerBound: "1",
    clarify: [
      { ask: "How big can the grid be?", matters: true, answer: "Up to 100 × 100. The count fits in an integer, but trying every path would take forever." },
      { ask: "Are there any blocked cells?", matters: true, answer: "No, not in this version." },
      { ask: "Is a 1 × 1 grid possible?", matters: true, answer: "Yes: there’s exactly one path, staying where you are." },
      { ask: "Can the robot move up or left?", matters: false, answer: "No, only right or down, as stated." },
    ],
    approaches: [
      { name: "Try every path, recursively", time: "2ⁿ", works: true, why: "Correct, but the number of paths explodes, and the same cells are counted again and again." },
      { name: "Fill a table: each cell = the cell above + the cell to the left", time: "n²", works: true, best: true, why: "Each cell is computed once from two neighbours: O(m·n)." },
      { name: "Count with a formula: choose which of the m + n − 2 moves go down", time: "n", works: true, best: true, why: "Also correct, and faster, but it’s the table that generalises (to obstacles, for instance)." },
      { name: "Greedy: always move right first", time: "n", works: false, why: "That’s one path, not the number of paths." },
    ],
    followUp: {
      ask: "What if some cells were blocked?",
      choices: [
        { text: "Same table, but a blocked cell has 0 paths", correct: true, why: "Paths can’t pass through it, so it contributes nothing to the cells after it." },
        { text: "The formula still works", why: "The formula counts paths through blocked cells too." },
        { text: "Use a heap", why: "Nothing here needs the smallest item: it’s counting." },
      ],
    },
  },
  {
    slug: "course-schedule", pattern: "topological-sort", title: "Course Schedule", url: url("course-schedule"), difficulty: "Medium", concepts: ["topological-sort", "graphs"],
    statement: "There are num_courses courses, numbered 0 to num_courses − 1. Each pair [a, b] in prerequisites means course b must be taken before course a. Return True if it’s possible to take every course.",
    solution: "course_schedule", entry: "can_finish", params: ["num_courses", "prerequisites"],
    example: [v(4), v([[1, 0], [2, 0], [3, 1], [3, 2]])], exampleLabel: "num_courses = 4, prerequisites = [[1, 0], [2, 0], [3, 1], [3, 2]] → True",
    edgeCases: [
      [v(2), v([[1, 0], [0, 1]])], [v(1), v([])], [v(3), v([[1, 0], [2, 1], [0, 2]])], [v(5), v([[1, 0], [2, 1], [3, 2], [4, 3]])],
      [v(3), v([])], [v(4), v([[1, 0], [0, 1], [3, 2]])], [v(3), v([[0, 1], [0, 2], [1, 2]])], [v(2), v([[0, 0]])],
    ],
    growth: { sizes: [8, 16, 32, 64, 128], input: (n) => [v(n), v(Array.from({ length: n - 1 }, (_, i) => [i + 1, i]))], target: "n" },
    lowerBound: "n",
    clarify: [
      { ask: "Can the prerequisites form a loop?", matters: true, answer: "Yes. Courses in a loop can never be taken." },
      { ask: "Can one course have several prerequisites?", matters: true, answer: "Yes, any number." },
      { ask: "How many courses and pairs can there be?", matters: true, answer: "Up to 2,000 courses and 5,000 pairs." },
      { ask: "Do the courses have names?", matters: false, answer: "No, just numbers." },
    ],
    approaches: [
      { name: "Repeatedly take any course with nothing left to wait on", time: "n", works: true, best: true, why: "Each course and pair is handled once: O(V + E). Courses never taken are stuck in a loop." },
      { name: "Depth-first search, looking for a loop", time: "n", works: true, best: true, why: "Also O(V + E): a loop exists exactly when the search meets a course it’s still exploring." },
      { name: "Try every possible order of courses", time: "n!", works: true, why: "Correct in principle, but there are n! orders." },
      { name: "Sort the pairs, then check each in turn", time: "n log n", works: false, why: "Sorting pairs doesn’t follow chains of prerequisites, so loops go unnoticed." },
    ],
    followUp: {
      ask: "Now return an order to take the courses in, not just whether one exists.",
      choices: [
        { text: "Record the order in which courses come off the queue", correct: true, why: "Each course is taken only after everything it waits on, so that order works." },
        { text: "Sort the courses by number", why: "Numbers say nothing about prerequisites." },
        { text: "Sort the courses by how many prerequisites they have", why: "A course with one prerequisite can still come after a long chain." },
      ],
    },
  },
  {
    slug: "redundant-connection", pattern: "union-find", title: "Redundant Connection", url: url("redundant-connection"), difficulty: "Medium", concepts: ["union-find", "graphs"],
    statement: "A tree of n nodes, numbered 1 to n, had one extra edge added. Given the edges in order, return an edge that can be removed so that a tree remains. If several could, return the one that appears last.",
    solution: "redundant_connection", entry: "find_redundant_connection", params: ["edges"],
    example: [v([[1, 2], [1, 3], [2, 3]])], exampleLabel: "edges = [[1, 2], [1, 3], [2, 3]] → [2, 3]",
    edgeCases: [
      [v([[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]])], [v([[1, 2], [2, 3], [1, 3]])], [v([[3, 4], [1, 2], [2, 4], [3, 5], [2, 5]])],
      [v([[1, 4], [3, 4], [1, 3], [1, 2], [4, 5]])], [v([[2, 1], [3, 1], [4, 2], [1, 4]])], [v([[1, 2], [1, 3], [1, 4], [3, 4]])],
    ],
    growth: { sizes: [8, 16, 32, 64, 128], input: (n) => [v([...Array.from({ length: n - 1 }, (_, i) => [i + 1, i + 2]), [1, n]])], target: "n" },
    lowerBound: "n",
    clarify: [
      { ask: "Is the graph connected?", matters: true, answer: "Yes: it was a tree, plus one edge." },
      { ask: "If several edges could be removed, which one should I return?", matters: true, answer: "The one that appears last in the list." },
      { ask: "Are the edges one-way?", matters: true, answer: "No, each edge goes both ways." },
      { ask: "Are the nodes numbered from 0 or 1?", matters: false, answer: "From 1. It only changes the size of an array." },
    ],
    approaches: [
      { name: "Union-find: return the first edge that joins two nodes already connected", time: "n", works: true, best: true, why: "Each edge is one find-and-join, nearly O(1) each: about O(n)." },
      { name: "For each edge, from the last, remove it and search the rest to see if it’s still connected", time: "n²", works: true, why: "Correct, but a full search for every edge: O(n²)." },
      { name: "Return the last edge in the list", time: "1", works: false, why: "The last edge isn’t always part of the loop." },
      { name: "Find the node with the most edges, and remove one of them", time: "n", works: false, why: "The loop needn’t pass through the busiest node." },
    ],
    followUp: {
      ask: "How would you count the separate groups in a graph instead?",
      choices: [
        { text: "Join the ends of every edge, then count the distinct roots", correct: true, why: "Each group ends with exactly one root." },
        { text: "Count the edges", why: "The number of edges doesn’t tell you how they’re grouped." },
        { text: "Sort the edges and count the gaps", why: "Edge order says nothing about which nodes are connected." },
      ],
    },
  },
];
