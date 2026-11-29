import { useEffect, useId, useRef, useState } from "react";
import { PROBLEMS, type Problem } from "../content/problems";
import { useEvidence } from "../knowledge/evidence";
import { assess, summarize } from "../knowledge/model";
import { matchProblems } from "../lib/match";
import { migrateOld } from "../lib/notes";
import { serverStatus } from "../lib/remote";

// Home is a search box, and nothing else (ADR 0020). Everything else is one quiet menu away.

interface Props {
  onOpen: (slug: string) => void;
  onExplain: (query: string) => void;
  onMap: () => void;
  onRoadmap: () => void;
  onReview: () => void;
  onInterview: () => void;
  onDrill: () => void;
}

export function Home({ onOpen, onExplain, onMap, onRoadmap, onReview, onInterview, onDrill }: Props) {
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
    input.current?.focus();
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

  return (
    <main className="home home-search">
      <Menu onRoadmap={onRoadmap} onReview={onReview} onInterview={onInterview} onMap={onMap} onDrill={onDrill} />
      <h1 className="wordmark">Pillow</h1>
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
    </main>
  );
}

/** One quiet button in the corner: the rest of Pillow, out of the way until wanted. */
function Menu({ onRoadmap, onReview, onInterview, onMap, onDrill }: { onRoadmap: () => void; onReview: () => void; onInterview: () => void; onMap: () => void; onDrill: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const due = summarize(assess(useEvidence())).due;
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  const items: [string, () => void, string?][] = [
    ["Roadmap", onRoadmap],
    ["Review", onReview, due ? String(due) : undefined],
    ["Which trick?", onDrill],
    ["Mock interview", onInterview],
    ["Your map", onMap],
  ];
  return (
    <div className="menu" ref={ref}>
      <button type="button" className="menu-button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M3.5 6h13M3.5 10h13M3.5 14h13" /></svg>
        {due > 0 && !open && <span className="menu-dot" aria-hidden="true" />}
      </button>
      {open && (
        <ul className="menu-list" role="menu">
          {items.map(([label, go, badge]) => (
            <li key={label} role="none">
              <button type="button" role="menuitem" onClick={() => { setOpen(false); go(); }}>
                <span>{label}</span>
                {badge && <span className="menu-badge" aria-label={`${badge} due`}>{badge}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
