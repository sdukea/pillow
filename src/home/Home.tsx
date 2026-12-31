import { useEffect, useId, useMemo, useRef, useState } from "react";
import { PROBLEMS, type Problem } from "../content/problems";
import { useEvidence, workedProblems } from "../knowledge/evidence";
import { assess } from "../knowledge/model";
import { dueForReview } from "../review/queue";
import { useFocus } from "../today/focus";
import { matchProblems } from "../lib/match";
import { migrateOld, useFinished } from "../lib/notes";
import { serverStatus } from "../lib/remote";
import { useLeetCode } from "../leetcode/store";
import { currentWeek } from "../curriculum/progress";
import { WEEKS } from "../curriculum/weeks";
import { placementTaken } from "../diagnostic/store";
import { Puzzle } from "./Cushions";

// Home is a calm welcome for everyone (ADR 0024): one sentence, one button for the one next step,
// and two other ways in. Search is a small button in the corner. A new student is greeted with something to do, not something to read: two
// pillows to tap. A returning one gets a welcome and their next step. Everything shares one column. The button is whatever comes next: today's session when something's due, the
// lesson under way, the next problem, or a first problem. Your Pillow (Today, the shelf and the
// path, ADR 0023) is its own page, one quiet link away.

interface Props {
  onOpen: (slug: string) => void;
  onExplain: (query: string) => void;
  onGo: (path: string) => void;
  /** Open the next problem on the student's path (the first one, for a new student). */
  onStart: () => void;
}

export function Home({ onOpen, onExplain, onGo, onStart }: Props) {
  const finished = useFinished();
  const log = useEvidence();
  const states = useMemo(() => assess(log), [log]);
  const returning = finished.size > 0;
  const leetcode = useLeetCode();
  // What's due: what they chose to fix and weak concepts (up to three), and the reviews FSRS has scheduled.
  const focus = useFocus();
  const weak = new Set([...focus.map((f) => f.concept), ...[...states.values()].filter((st) => st.state === "shaky").map((st) => st.id)]);
  const due = Math.min(3, weak.size) + dueForReview(states).filter((st) => !weak.has(st.id)).length;
  // A lesson already begun, and not finished, is the one to go back to.
  const started = PROBLEMS.find((p) => workedProblems(log).has(p.slug) && !finished.has(p.slug));
  // The level: from the placement check or what they've learned. A LeetCode plan sets its own pace.
  const placed = placementTaken();
  const week = WEEKS[currentWeek(states, log) - 1];
  const level = (placed || returning) && !leetcode?.goal ? `Week ${week.week}: ${week.title.toLowerCase()}` : null;
  // Brand new: nothing answered, finished or brought in. They get the puzzle.
  const fresh = !returning && !placed && !leetcode && log.length === 0;
  const [solved, setSolved] = useState(false);
  const [knows, setKnows] = useState(false); // tapped "I already know some"
  // Something new to learn, which is home's main button unless reviews are due; then it's beside it.
  const learn = started ? { label: `Continue ${started.title}`, small: `Halfway: ${started.title}`, tile: "Continue lesson", why: `You were partway through ${started.title}.`, go: () => onOpen(started.slug) }
    : leetcode?.goal === "refresh" ? { label: "Continue my refresh", small: "From LeetCode", tile: "Continue my refresh", why: "Your next pattern to bring back is ready.", go: onStart }
    : returning || leetcode?.goal ? { label: "Next problem", small: "Learn something new", tile: "Next problem", why: "Your next problem is ready when you are.", go: onStart }
    : placed ? { label: "Start my first lesson", small: "Learn something new", tile: "First lesson", why: "We found your level. Your first lesson is ready.", go: onStart }
    // The lesson of what they just did by hand, without asking them to do it again.
    : fresh && solved ? { label: "Learn the trick", small: "", tile: "", why: "", go: () => onGo("/p/two-sum?warm=1") }
    : { label: "Try your first problem", small: "Learn something new", tile: "First problem", why: "", go: onStart };
  const next = due > 0 ? { label: "Start today’s session", why: `${due} quick question${due === 1 ? "" : "s"} to keep what you’ve learned.`, go: () => onGo("/today") } : learn;
  const [query, setQuery] = useState("");
  const [finding, setFinding] = useState(false);
  const [active, setActive] = useState(0);
  const [canExplain, setCanExplain] = useState(false);
  // The 205 roadmap problems, loaded on the first keystroke so the first page stays small.
  const [roadmap, setRoadmap] = useState<{ slug: string; title: string; difficulty: string }[] | null>(null);
  useEffect(() => {
    if (!query.trim() || roadmap) return;
    import("../curriculum/curriculum").then((m) => setRoadmap(m.CURRICULUM.filter((p) => p.lesson === "planned").map((p) => ({ slug: p.slug, title: p.title, difficulty: p.difficulty }))));
  }, [query, roadmap]);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (finding) input.current?.focus(); }, [finding]);
  const stopFinding = () => { setFinding(false); setQuery(""); setActive(0); };
  const listId = useId();

  useEffect(() => {
    document.title = "Pillow";
    migrateOld(PROBLEMS);
    // "Explain" a problem that isn't built in only when a server can actually do it. Static builds
    // (GitHub Pages) have no server, so they don't even ask; set VITE_EXPLAIN=1 where one runs.
    if (!import.meta.env.VITE_EXPLAIN) return;
    let live = true;
    serverStatus().then((s) => { if (live) setCanExplain(s.explain); });
    return () => { live = false; };
  }, []);

  const typed = query.trim();
  const matches = matchProblems(query);
  const words = typed.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1);
  const planned = typed && roadmap ? roadmap.filter((r) => words.length && words.every((w) => r.title.toLowerCase().includes(w))).slice(0, 6) : [];
  const options: ({ kind: "open"; p: Problem } | { kind: "planned"; slug: string; title: string; difficulty: string } | { kind: "explain" })[] = [
    ...matches.map((p) => ({ kind: "open" as const, p })),
    ...planned.map((r) => ({ kind: "planned" as const, ...r })),
    ...(typed && canExplain ? [{ kind: "explain" as const }] : []),
  ];
  const choose = (i: number) => {
    const o = options[i];
    if (!o) return;
    if (o.kind === "open") onOpen(o.p.slug);
    else if (o.kind === "planned") onOpen(o.slug);
    else onExplain(typed);
  };

  const search = (
    <form className="ask" role="search" onSubmit={(e) => { e.preventDefault(); choose(active); }}>
        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4 4" /></svg>
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-label="Find a problem: its name or number"
          aria-expanded={options.length > 0}
          aria-controls={listId}
          aria-activedescendant={options.length ? `${listId}-${active}` : undefined}
          placeholder="Two Sum, 20, Binary Search…"
          value={query}
          autoComplete="off"
          spellCheck={false}
          onBlur={() => { if (!query.trim()) stopFinding(); }}
          onChange={(e) => { setQuery(e.target.value); setActive(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(options.length - 1, a + 1)); }
            else if (e.key === "Escape") { e.preventDefault(); stopFinding(); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
          }}
        />
        {(options.length > 0 || typed) && (
          <ul className="suggestions" id={listId} role="listbox" aria-label="Problems">
            {options.map((o, i) => (
              <li
                key={o.kind === "open" ? o.p.slug : o.kind === "planned" ? o.slug : "explain"}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                className={i === active ? "is-active" : ""}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => { e.preventDefault(); choose(i); }}
              >
                {o.kind === "open" ? (
                  <><span className="sg-num">{o.p.leetcode.number}</span><span className="sg-title">{o.p.title}</span><span className="sg-meta">Lesson</span></>
                ) : o.kind === "planned" ? (
                  <><span className="sg-num">·</span><span className="sg-title">{o.title}</span><span className="sg-meta">{o.difficulty} · trick and closest lesson</span></>
                ) : (
                  <><span className="sg-num">+</span><span className="sg-title">Explain “{typed.length > 60 ? `${typed.slice(0, 60)}…` : typed}”</span></>
                )}
              </li>
            ))}
            {options.length === 0 && <li className="sg-none" role="presentation">No lesson for that yet.</li>}
          </ul>
        )}
      </form>
  );

  return (
    <main className="home welcome">
      {/* For someone who came for one problem: there when wanted, not asking for attention. */}
      <div className="find">
        {finding ? search : (
          <button type="button" className="glass-circle" aria-label="Search problems" onClick={() => setFinding(true)}>
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4 4" /></svg>
          </button>
        )}
      </div>
      <h1 className="wordmark">Pillow</h1>
      {next.why ? (
        <section className="welcome-back">
          {level && <p className="welcome-level">{level}</p>}
          <h2>{returning || started || due > 0 || leetcode ? "Welcome back" : "You’re ready to start"}</h2>
          <p>{next.why}</p>
        </section>
      ) : <p className="welcome-line">Understand interview problems, one idea at a time.</p>}
      {fresh && <Puzzle onSolved={() => setSolved(true)} />}
      <button type="button" className="btn-filled welcome-start" onClick={next.go}>{next.label}</button>
      <div className={`ways ${knows ? "opened" : ""}`}>
        {returning || leetcode ? (
          <>
            {due > 0 && <button type="button" className="way" onClick={learn.go}><small>{learn.small}</small> <span>{learn.tile}</span></button>}
            {due === 0 && leetcode && <button type="button" className="way" onClick={() => onGo("/leetcode")}><small>From LeetCode</small> <span>Your plan</span></button>}
            <button type="button" className="way" onClick={() => onGo("/pillow")}><small>{finished.size} lesson{finished.size === 1 ? "" : "s"} learned</small> <span>Your Pillow</span></button>
          </>
        ) : knows ? (
          <>
            <button type="button" className="way" autoFocus onClick={() => onGo("/placement")}><small>Take a quick check</small> <span>Find my level</span></button>
            <button type="button" className="way" onClick={() => onGo("/leetcode")}><small>Bring what I’ve solved</small> <span>Use LeetCode</span></button>
          </>
        ) : <button type="button" className="way one" onClick={() => setKnows(true)}>I already know some</button>}
      </div>
    </main>
  );
}
