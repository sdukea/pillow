import { useMemo, useState } from "react";
import { CURRICULUM, type CurriculumProblem } from "../curriculum/curriculum";
import { readiness, type Pattern } from "../curriculum/readiness";
import { nextProblem, progressOf, type Progress } from "../curriculum/roadmap";
import { WEEKS } from "../curriculum/weeks";
import { conceptById, type ConceptId, displayName } from "../knowledge/concepts";
import { type Evidence, useEvidence } from "../knowledge/evidence";
import { assess, type ConceptState } from "../knowledge/model";
import { misconceptionById } from "../knowledge/misconceptions";
import { type Note, useFinished, useNotes } from "../lib/notes";
import { buildPlan, nextInPlan } from "../leetcode/plan";
import { useLeetCode } from "../leetcode/store";
import { useWords, type Words } from "../shelf/words";
import { useFocus } from "../today/focus";
import { dueCount, weakConcepts } from "../today/session";

// Your Pillow (Brief 2, B; shown once a first lesson is finished, ADR 0024): below the search, the three things a student comes back for. Today is
// the one thing to do; the shelf is what they've learned, in their own words; the path is where they
// are on the way to interview-ready. Loaded after the search box, since it needs the curriculum.

const PROGRESS: Record<Progress, string> = { new: "Not yet", recognised: "Recognised", started: "Started", learned: "Learned" };

interface Props {
  onOpen: (slug: string) => void;
  onToday: () => void;
  onRecap: (slug: string) => void;
  onGo: (path: string) => void;
}

export default function YourPillow({ onOpen, onToday, onRecap, onGo }: Props) {
  const log = useEvidence();
  const states = useMemo(() => assess(log), [log]);
  const finished = useFinished();
  const ready = useMemo(() => readiness(states, log, finished), [states, log, finished]);
  return (
    <>
      <TodayCard states={states} log={log} finished={finished} onToday={onToday} onOpen={onOpen} />
      <Shelf states={states} log={log} onRecap={onRecap} />
      <Path ready={ready} log={log} finished={finished} onOpen={onOpen} onGo={onGo} />
    </>
  );
}

function TodayCard({ states, log, finished, onToday, onOpen }: {
  states: Map<ConceptId, ConceptState>; log: Evidence[]; finished: ReadonlySet<string>; onToday: () => void; onOpen: (slug: string) => void;
}) {
  const focus = useFocus();
  const due = dueCount(states, focus.map((f) => f.concept));
  // To fix: what they chose from an interview, and weak concepts, at most three in a session.
  const fix = Math.min(3, new Set([...focus.map((f) => f.concept), ...weakConcepts(states).map((s) => s.id)]).size);
  // A LeetCode plan decides what's next while it lasts; otherwise it's the roadmap's next lesson.
  const mine = useLeetCode();
  const next = (mine?.goal && nextInPlan(buildPlan(mine.goal, new Set(mine.solved), new Set([...finished, ...mine.done]), CURRICULUM))) || nextProblem(states, log, finished);
  if (due > 0) {
    const minutes = Math.max(3, Math.round((due + 3) * 0.8));
    return (
      <section className="yp-today" aria-labelledby="yp-today-title">
        <p className="eyebrow">Today</p>
        <h2 id="yp-today-title">{fix ? `${fix} to fix, ` : ""}{due - fix} to review, and a few Which trick?</h2>
        <p className="yp-sub">About {minutes} minutes. What you miss comes back sooner.</p>
        <button type="button" className="btn-filled" onClick={onToday}>Start today’s session</button>
      </section>
    );
  }
  if (!next) {
    return (
      <section className="yp-today" aria-labelledby="yp-today-title">
        <p className="eyebrow">Today</p>
        <h2 id="yp-today-title">Nothing due, and every lesson done</h2>
        <p className="yp-sub">Keep your tricks fresh: they’ll come back here when they start to fade.</p>
      </section>
    );
  }
  const week = WEEKS[next.week - 1];
  return (
    <section className="yp-today" aria-labelledby="yp-today-title">
      <p className="eyebrow">Today</p>
      <h2 id="yp-today-title">Next: {next.title}</h2>
      <p className="yp-sub">Week {next.week}: {week.title.toLowerCase()}. Nothing to review right now.</p>
      <button type="button" className="btn-filled" onClick={() => onOpen(next.slug)}>{next.lesson === "built" ? "Start the lesson" : "Open the problem"}</button>
    </section>
  );
}

/** How well they'd recall it now, from the FSRS memory of the problem's main concept. */
function recallStatus(s: ConceptState | undefined): { label: string; tone: string } {
  if (!s?.recall) return { label: "New", tone: "new" };
  if (s.due || s.recall < 0.85) return { label: "Fading", tone: "fading" };
  return { label: "Fresh", tone: "fresh" };
}

function Shelf({ states, log, onRecap }: { states: Map<ConceptId, ConceptState>; log: Evidence[]; onRecap: (slug: string) => void }) {
  const notes = useNotes();
  const words = useWords();
  return (
    <section className="yp-shelf" aria-labelledby="yp-shelf-title">
      <h2 id="yp-shelf-title" className="yp-h">Your shelf</h2>
      {notes.length ? (
        <ul className="yp-cards">
          {notes.map((n) => <ShelfCard key={n.slug} note={n} words={words[n.slug] ?? {}} log={log} states={states} onRecap={onRecap} />)}
        </ul>
      ) : (
        <p className="yp-empty">Finish a lesson and its card lands here: the trick, how to spot it, and the line you wrote.</p>
      )}
    </section>
  );
}

function ShelfCard({ note, words, log, states, onRecap }: { note: Note; words: Words; log: Evidence[]; states: Map<ConceptId, ConceptState>; onRecap: (slug: string) => void }) {
  const primary = CURRICULUM.find((p) => p.slug === note.slug)?.primary;
  const status = recallStatus(primary ? states.get(primary) : undefined);
  const missed = [...log].reverse().find((e) => e.problem === note.slug && e.misconception && !e.review);
  const mistake = missed ? misconceptionById.get(missed.misconception!) : undefined;
  return (
    <li>
      <button type="button" className="yp-card" onClick={() => onRecap(note.slug)}>
        <span className="yp-card-top">
          <span className="yp-card-title">{note.title}</span>
          <span className={`yp-recall ${status.tone}`}>{status.label}</span>
        </span>
        <span className="yp-trick">{note.trick}</span>
        <span className="yp-line"><strong>Spot it:</strong> {note.recognize}</span>
        {words.keyLine && <span className="yp-line"><strong>You wrote:</strong> <code>{words.keyLine}</code></span>}
        {words.explanation && <span className="yp-line"><strong>In your words:</strong> {words.explanation}</span>}
        {mistake && <span className="yp-line yp-mistake"><strong>Watch out:</strong> you once thought {mistake.belief}.</span>}
      </button>
    </li>
  );
}

function Path({ ready, log, finished, onOpen, onGo }: {
  ready: ReturnType<typeof readiness>; log: Evidence[]; finished: ReadonlySet<string>; onOpen: (slug: string) => void; onGo: (path: string) => void;
}) {
  const [open, setOpen] = useState<number>(ready.week);
  return (
    <section className="yp-path" aria-labelledby="yp-path-title">
      <h2 id="yp-path-title" className="yp-h">Your path</h2>
      {ready.canSolve > 0 ? (
        <p className="yp-ready">{ready.canSolve} of {ready.patterns.length} patterns · week {ready.week} of {WEEKS.length}</p>
      ) : (
        <p className="yp-ready">Week {ready.week}: {WEEKS[ready.week - 1].title.toLowerCase()}</p>
      )}
      <ol className="yp-weeks">
        {WEEKS.map((w) => {
          const state = w.week < ready.week ? "done" : w.week === ready.week ? "now" : "later";
          const expanded = open === w.week;
          return (
            <li key={w.week} className={`yp-week ${state}`}>
              <button type="button" className="yp-week-head" aria-expanded={expanded} onClick={() => setOpen(expanded ? 0 : w.week)}>
                <i className="yp-node" aria-hidden="true" />
                <span className="yp-week-num">Week {w.week}</span>
                <span className="yp-week-title">{w.title}</span>
                {state === "now" && <span className="yp-here">You’re here</span>}
              </button>
              {expanded && <WeekDetail week={w.week} patterns={ready.patterns.filter((p) => p.week === w.week)} log={log} finished={finished} onOpen={onOpen} />}
            </li>
          );
        })}
      </ol>
      <p className="yp-links">
        <button type="button" className="link" onClick={() => onGo("/map")}>Concepts</button>
        <span aria-hidden="true"> · </span>
        <button type="button" className="link" onClick={() => onGo("/roadmap")}>All 205 problems</button>
        <span aria-hidden="true"> · </span>
        <button type="button" className="link" onClick={() => onGo("/placement")}>Find your starting week</button>
        <span aria-hidden="true"> · </span>
        <button type="button" className="link" onClick={() => onGo("/leetcode")}>Your LeetCode</button>
        <span aria-hidden="true"> · </span>
        <button type="button" className="link" onClick={() => onGo("/interview")}>Mock interview</button>
      </p>
    </section>
  );
}

function WeekDetail({ week, patterns, log, finished, onOpen }: { week: number; patterns: Pattern[]; log: Evidence[]; finished: ReadonlySet<string>; onOpen: (slug: string) => void }) {
  const solved = new Set(useLeetCode()?.solved);
  const problems: CurriculumProblem[] = CURRICULUM.filter((p) => p.week === week && p.tier === "core");
  return (
    <div className="yp-detail">
      {patterns.length > 0 && (
        <ul className="yp-checkpoints" aria-label="Patterns this week">
          {patterns.map((pt) => (
            <li key={pt.concept} className={pt.state === "understood" ? "met" : ""}>
              <i role="img" className={`yp-check ${pt.state === "understood" ? "met" : ""}`} aria-label={pt.state === "understood" ? "met" : "not yet"} />
              <span className="yp-cp-name">{displayName(pt.concept)}</span>
              <span className="yp-cp-means">{conceptById.get(pt.concept)!.means}</span>
            </li>
          ))}
        </ul>
      )}
      {problems.length ? (
        <ul className="yp-problems" aria-label="Problems this week">
          {problems.map((p) => {
            const progress = progressOf(log, p.slug, finished);
            return (
              <li key={p.slug}>
                <button type="button" className="yp-problem" onClick={() => onOpen(p.slug)}>
                  <span className="yp-p-title">{p.title}</span>
                  <span className={`yp-state ${progress}`}>{progress === "new" && solved.has(p.slug) ? "Solved on LeetCode" : PROGRESS[progress]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="yp-empty">Review what’s due, and practise unseen problems against the clock.</p>
      )}
    </div>
  );
}
