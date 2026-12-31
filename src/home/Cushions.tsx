import { useState } from "react";
import type { Note } from "../lib/notes";

// Home's one memorable thing: pillows. A new student meets six with numbers on them and a tiny task,
// which is Two Sum done by hand; a returning one sees a pillow for each lesson they've finished.

function Shape() {
  return (
    <svg className="cushion-shape" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path className="under" d={OUTLINE} transform="translate(0 7)" />
      <path className="over" d={OUTLINE} />
      <path className="sheen" d={SHEEN} />
    </svg>
  );
}
/** A plump pillow: rounded corners, sides that only just curve in. */
const OUTLINE = "M20 5C36 9 64 9 80 5C93 2 98 8 95 20C92 36 92 58 95 74C98 87 93 92 80 89C64 86 36 86 20 89C7 92 2 87 5 74C8 58 8 36 5 20C2 8 7 2 20 5Z";
/** Where the light catches it. */
const SHEEN = "M22 17C36 20 50 20 62 18";

// Not the numbers from Two Sum's first slide: they'll meet those next. Only 6 and 4 make 10.
const NUMBERS = [8, 6, 1, 3, 5, 4];
const TARGET = 10;

/** Two Sum, by hand, in five seconds. Never recorded: it's a hello, not a test. */
export function Puzzle({ onSolved }: { onSolved: () => void }) {
  const [picked, setPicked] = useState<number[]>([]);
  const [missed, setMissed] = useState<string | null>(null);
  const sum = picked.reduce((t, i) => t + NUMBERS[i], 0);
  const solved = picked.length === 2 && sum === TARGET;
  const tap = (i: number) => {
    if (solved) return;
    setMissed(null);
    if (picked.includes(i)) { setPicked(picked.filter((x) => x !== i)); return; }
    const next = [...picked, i];
    if (next.length < 2) { setPicked(next); return; }
    const [a, b] = next.map((x) => NUMBERS[x]);
    if (a + b === TARGET) { setPicked(next); onSolved(); return; }
    setMissed(`${a} and ${b} make ${a + b}. Try another two.`);
    setPicked([]);
  };
  return (
    <section className="puzzle" aria-labelledby="puzzle-ask">
      <h2 id="puzzle-ask" className="puzzle-ask">{solved ? "You just did an interview problem" : `Tap two that make ${TARGET}`}</h2>
      <div className="cushions">
        {NUMBERS.map((n, i) => (
          <button key={n} type="button" aria-pressed={picked.includes(i)} aria-disabled={solved || undefined}
            className={`cushion ${picked.includes(i) ? (solved ? "right" : "on") : ""}`} onClick={() => tap(i)}>
            <Shape /><span>{n}</span>
          </button>
        ))}
      </div>
      <p className="puzzle-say" role="status">
        {solved ? "By hand, that’s easy. With a million numbers, you need the trick." : missed ?? ""}
      </p>
    </section>
  );
}

const SHOWN = 6;

/** A pillow for each finished lesson, newest first. Each opens its one-minute recap. */
export function Learned({ notes, onRecap }: { notes: Note[]; onRecap: (slug: string) => void }) {
  return (
    <ul className="cushions learned" aria-label="Lessons you’ve finished">
      {notes.slice(0, SHOWN).map((n) => (
        <li key={n.slug}><button type="button" className="cushion wide" onClick={() => onRecap(n.slug)}><Shape /><span>{n.title}</span></button></li>
      ))}
    </ul>
  );
}
