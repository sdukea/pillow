import { useEffect, useMemo, useRef, useState } from "react";
import { CURRICULUM } from "../curriculum/curriculum";
import { displayName } from "../knowledge/concepts";
import { useFinished } from "../lib/notes";
import { parseSolved } from "./parse";
import { buildPlan, type Goal, nextInPlan, touched } from "./plan";
import { removeLeetCode, saveSolved, setGoal, useLeetCode } from "./store";

// Bring your LeetCode (ADR 0027): read what's been solved, ask one short question, and turn the
// answer into a plan. Three states of one page: bring it in, choose, and the plan.

const LIST_URL = "https://leetcode.com/api/problems/all/";
const SHOWN = 6;

interface Props { onOpen: (slug: string) => void; onHome: () => void }

export function LeetCode({ onOpen, onHome }: Props) {
  const mine = useLeetCode();
  const [again, setAgain] = useState(false);
  useEffect(() => { document.title = "Your LeetCode · Pillow"; }, []);
  const bring = !mine || again;
  return (
    <main className="review lc">
      <header className="map-top">
        <button type="button" className="glass-circle" onClick={onHome} aria-label="Back to Pillow">
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5" /></svg>
        </button>
        <div>
          <h1>Your LeetCode</h1>
          {mine && <p className="map-sub">{mine.total} solved · {mine.solved.length} on the roadmap</p>}
        </div>
      </header>
      {bring ? <Bring onDone={() => setAgain(false)} /> : <Plan onOpen={onOpen} />}
      {mine && (
        <p className="yp-links">
          {again
            ? <button type="button" className="link" onClick={() => setAgain(false)}>Cancel</button>
            : <button type="button" className="link" onClick={() => setAgain(true)}>Read my LeetCode again</button>}
          <span aria-hidden="true"> · </span>
          <button type="button" className="link" onClick={() => { removeLeetCode(); setAgain(false); }}>Remove it</button>
        </p>
      )}
    </main>
  );
}

function Bring({ onDone }: { onDone: () => void }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const read = (t: string) => {
    const r = parseSolved(t, CURRICULUM);
    if (!r.ok) { setError(r.message); return false; }
    saveSolved(r.solved, r.total);
    onDone();
    return true;
  };
  return (
    <section className="pl-card lc-bring">
      <ol className="lc-steps">
        <li>
          <p>Signed in to LeetCode? Open your list.</p>
          <a className="btn-gray" href={LIST_URL} target="_blank" rel="noreferrer">Open my list ↗</a>
        </li>
        <li>
          <label htmlFor="lc-paste">Copy the whole page, and paste it here.</label>
          <textarea id="lc-paste" className="ss-say-input" rows={3} value={text} spellCheck={false} placeholder="Or type problem names, one per line"
            aria-describedby={error ? "lc-error" : undefined} aria-invalid={!!error}
            onChange={(e) => { setText(e.target.value); setError(null); }}
            onPaste={(e) => {
              // LeetCode's page is megabytes of text: read it straight away rather than draw it in the box.
              const t = e.clipboardData.getData("text");
              if (!t.trim().startsWith("{")) return;
              e.preventDefault();
              read(t);
            }} />
          <div className="ss-say-actions">
            <button type="button" className="btn-filled" disabled={!text.trim()} onClick={() => read(text)}>Read it</button>
            <button type="button" className="link" onClick={() => file.current?.click()}>Choose a saved file</button>
            <input ref={file} type="file" hidden accept=".json,.txt,.csv,application/json,text/plain" aria-label="Your saved LeetCode list"
              onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) read(await f.text()); }} />
          </div>
        </li>
      </ol>
      {error && <p id="lc-error" className="lc-error" role="alert">{error}</p>}
      <p className="yp-sub">No password needed. Your list stays in this browser.</p>
    </section>
  );
}

function Plan({ onOpen }: { onOpen: (slug: string) => void }) {
  const mine = useLeetCode()!;
  const finished = useFinished();
  const solved = useMemo(() => new Set(mine.solved), [mine.solved]);
  const done = useMemo(() => new Set([...finished, ...mine.done]), [finished, mine.done]);
  const patterns = useMemo(() => touched(solved, CURRICULUM), [solved]);
  const plan = useMemo(() => (mine.goal ? buildPlan(mine.goal, solved, done, CURRICULUM) : []), [mine.goal, solved, done]);
  const gap = useMemo(() => nextInPlan(buildPlan("continue", solved, done, CURRICULUM)), [solved, done]);

  if (!mine.goal) {
    const choices: { goal: Goal; title: string; why: string; off?: boolean }[] = [
      { goal: "refresh", title: "Refresh what I’ve solved", why: patterns.length ? `One problem for each of the ${patterns.length} pattern${patterns.length === 1 ? "" : "s"} you’ve touched.` : "None of these are on the roadmap yet.", off: !patterns.length },
      { goal: "continue", title: "Keep going", why: gap ? `New core problems, starting at week ${gap.week}.` : "You’ve solved every core problem.", off: !gap },
    ];
    return (
      <section className="lc-choose" aria-labelledby="lc-q">
        <h2 id="lc-q" className="yp-h">What next?</h2>
        {choices.map((c) => (
          <button key={c.goal} type="button" className="next-row lc-choice" disabled={c.off} onClick={() => setGoal(c.goal)}>
            <span className="next-title">{c.title}</span>
            <span className="next-why">{c.why}</span>
          </button>
        ))}
      </section>
    );
  }

  const left = plan.filter((i) => !i.done);
  const next = nextInPlan(plan);
  const other: Goal = mine.goal === "refresh" ? "continue" : "refresh";
  const otherLabel = other === "continue" ? "Keep going" : "Refresh what I’ve solved";
  const canSwitch = other === "continue" ? !!gap : patterns.length > 0;
  // A refresh is short, so it shows whole; the core problems left can be many, so only what's near.
  const rows = mine.goal === "refresh" ? plan : left.slice(0, SHOWN);
  return (
    <section aria-labelledby="lc-plan">
      <h2 id="lc-plan" className="yp-h">{mine.goal === "refresh" ? "Refresh" : "Keep going"}</h2>
      {next ? (
        <div className="yp-today lc-next">
          <p className="eyebrow">{mine.goal === "refresh" ? `${plan.length - left.length} of ${plan.length} patterns refreshed` : `${left.length} core problems to go`}</p>
          <h3>{next.title}</h3>
          <p className="yp-sub">{displayName(next.primary)} · week {next.week}</p>
          <button type="button" className="btn-filled" onClick={() => onOpen(next.slug)}>{next.lesson === "built" ? "Start the lesson" : "Open the problem"}</button>
        </div>
      ) : (
        <div className="yp-today lc-next" role="status">
          <h3>{mine.goal === "refresh" ? "You’re back on track" : "Every core problem solved"}</h3>
          <p className="yp-sub">{mine.goal === "refresh" ? "Every pattern you’d touched, refreshed. Ready to continue?" : "Try a mock interview, or refresh what’s fading."}</p>
        </div>
      )}
      {rows.length > 0 && (
        <ul className="yp-problems lc-rows" aria-label="Your plan">
          {rows.map((i) => (
            <li key={i.problem.slug}>
              <button type="button" className="yp-problem" onClick={() => onOpen(i.problem.slug)}>
                <span className="yp-p-title">{i.problem.title} <span className="lc-pattern">{displayName(i.problem.primary)}</span></span>
                <span className={`yp-state ${i.done ? "learned" : ""}`}>{i.done ? "Done" : i.again ? "Solve again" : "New"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {canSwitch && <p className="yp-links"><button type="button" className={next ? "link" : "btn-filled"} onClick={() => setGoal(other)}>{next ? `Switch to: ${otherLabel}` : otherLabel}</button></p>}
    </section>
  );
}
