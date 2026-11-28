# Reference repositories

Cloned for research into `pillow-references/` inside the project folder
(shallow clones). They're excluded from the repository in
`.git/info/exclude`, never committed. Nothing in them is run or copied into
Pillow without checking its license first.

| Repository | License | What it's useful for |
|---|---|---|
| [algorithm-visualizer/algorithm-visualizer](https://github.com/algorithm-visualizer/algorithm-visualizer) | MIT | How another tool turns code into visual steps: compare with our trace and spec engine |
| [sumitsingh4411/faang](https://github.com/sumitsingh4411/faang) | MIT | Problem lists commonly asked in interviews: candidates for the library |
| [jwasham/coding-interview-university](https://github.com/jwasham/coding-interview-university) | CC BY-SA 4.0 | A study plan covering CS fundamentals: checking our concept ontology for gaps |
| [cp-algorithms/cp-algorithms](https://github.com/cp-algorithms/cp-algorithms) | CC BY-SA 4.0 | Rigorous algorithm write-ups: correctness and complexity reference |
| [TheAlgorithms/Python](https://github.com/TheAlgorithms/Python) | MIT | Reference Python implementations, categorised by technique |
| [yangshun/tech-interview-handbook](https://github.com/yangshun/tech-interview-handbook) | MIT | Interview preparation: patterns, cheat sheets, a study plan (for M11, interview mode) |
| [open-spaced-repetition/fsrs4anki](https://github.com/open-spaced-repetition/fsrs4anki) | MIT | FSRS-6: **used**. Its formulas and default weights are ported into `src/knowledge/fsrs.ts`, with the MIT notice |

## Licensing rules

- **MIT:** code and text can be reused, as long as the copyright and license
  notice is kept wherever it's copied.
- **CC BY-SA 4.0** (coding-interview-university, cp-algorithms): copied text
  must credit the source, and the copied material must be released under the
  same license. Pillow's lessons are written by us; use these as research,
  not as text to paste.
- Never copy LeetCode's own problem statements; restate problems in our own
  words, as the lessons already do.
