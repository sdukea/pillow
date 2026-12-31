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

// Home is a calm welcome for everyone (ADR 0024): one sentence, one button for the one next step,
// and a quiet search. The button is whatever comes next: today's session when something's due, the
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
  const next = due > 0 ? { label: "Start today’s session", go: () => onGo("/today") }
    : started ? { label: `Continue ${started.title}`, go: () => onOpen(started.slug) }
    : leetcode?.goal === "refresh" ? { label: "Continue my refresh", go: onStart }
    : returning || leetcode?.goal ? { label: "Next problem", go: onStart }
    : { label: "Try your first problem", go: onStart };
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [canExplain, setCanExplain] = useState(false);
  // The 205 roadmap problems, loaded on the first keystroke so the first page stays small.
  const [roadmap, setRoadmap] = useState<{ slug: string; title: string; difficulty: string }[] | null>(null);
  useEffect(() => {
    if (!query.trim() || roadmap) return;
    import("../curriculum/curriculum").then((m) => setRoadmap(m.CURRICULUM.filter((p) => p.lesson === "planned").map((p) => ({ slug: p.slug, title: p.title, difficulty: p.difficulty }))));
  }, [query, roadmap]);
  const input = useRef<HTMLInputElement>(null);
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
          onChange={(e) => { setQuery(e.target.value); setActive(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(options.length - 1, a + 1)); }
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
      <h1 className="wordmark">Pillow</h1>
      <p className="welcome-line">Understand interview problems, one idea at a time.</p>
      <button type="button" className="btn-filled welcome-start" onClick={next.go}>{next.label}</button>
      {returning
        ? <button type="button" className="link welcome-alt" onClick={() => onGo("/pillow")}>Your Pillow: your shelf and your path</button>
        : <button type="button" className="link welcome-alt" onClick={() => onGo("/placement")}>Already know some? Find your level</button>}
      <button type="button" className="link welcome-alt" onClick={() => onGo("/leetcode")}>{leetcode ? "Your LeetCode plan" : "On LeetCode? Bring what you’ve solved"}</button>
      {search}
    </main>
  );
}
