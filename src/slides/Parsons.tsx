import { useMemo, useState } from "react";
import { shuffledIndices } from "../learn/Learn";

/**
 * Put the solution's lines in order (a Parsons problem): the step between reading code and writing
 * it (PILLOW_BRIEF 2.2, 4.1). Tap lines in order; Undo takes the last one back. Indentation is kept,
 * so the shape of the code is part of the clue.
 */
export function Parsons({ source, seed, onSolved }: { source: string; seed: string; onSolved: () => void }) {
  const lines = useMemo(() => source.split("\n").filter((l) => l.trim()), [source]);
  const order = useMemo(() => shuffledIndices(lines.length, `${seed}:parsons`), [lines.length, seed]);
  const [placed, setPlaced] = useState<number[]>([]);
  const [verdict, setVerdict] = useState<"right" | "wrong" | null>(null);
  const left = order.filter((i) => !placed.includes(i));
  const place = (i: number) => {
    const next = [...placed, i];
    setPlaced(next);
    if (next.length === lines.length) {
      // Identical lines are interchangeable: compare the text, not which copy was tapped.
      const right = next.every((k, pos) => lines[k] === lines[pos]);
      setVerdict(right ? "right" : "wrong");
      if (right) onSolved();
    }
  };
  return (
    <div className="parsons">
      <pre className="parsons-built" aria-label="Your order so far">
        {placed.length ? placed.map((k, pos) => <div key={pos}>{lines[k]}</div>) : <span className="muted">Tap the first line below.</span>}
      </pre>
      {verdict === "right" ? <p className="ss-verdict right" role="status">That’s the solution, line by line. Next time, try writing it.</p>
        : verdict === "wrong" ? <p className="ss-verdict wrong" role="status">Not quite in order. <button type="button" className="link" onClick={() => { setPlaced([]); setVerdict(null); }}>Start again</button></p>
        : (
          <>
            <div className="parsons-pool" role="group" aria-label="Lines to place">
              {left.map((i) => <button key={i} type="button" className="parsons-line" onClick={() => place(i)}>{lines[i].trim()}</button>)}
            </div>
            {placed.length > 0 && <button type="button" className="link" onClick={() => setPlaced(placed.slice(0, -1))}>Undo</button>}
          </>
        )}
    </div>
  );
}
