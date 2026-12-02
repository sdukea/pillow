import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { PROBLEMS, type Problem } from "../content/problems";
import { matchProblems } from "../lib/match";
import { migrateOld } from "../lib/notes";
import { serverStatus } from "../lib/remote";

// Home is Your Pillow (ADR 0023): search at the top, then Today, your shelf and your path. No menu:
// everything a student needs is on this one page or one tap from it.

const YourPillow = lazy(() => import("./YourPillow"));

interface Props {
  onOpen: (slug: string) => void;
  onExplain: (query: string) => void;
  onGo: (path: string) => void;
}

export function Home({ onOpen, onExplain, onGo }: Props) {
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
    document.title = "Your Pillow";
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

  return (
    <main className="home your-pillow">
      <h1 className="yp-title">Your Pillow</h1>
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
      <Suspense fallback={<div className="yp-loading" aria-busy="true" />}>
        <YourPillow onOpen={onOpen} onToday={() => onGo("/today")} onRecap={(slug) => onGo(`/p/${slug}/recap`)} onGo={onGo} />
      </Suspense>
    </main>
  );
}
