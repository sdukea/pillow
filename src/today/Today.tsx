import { useEffect, useRef, useState } from "react";
import { PROBLEMS, type Problem } from "../content/problems";
import { CURRICULUM } from "../curriculum/curriculum";
import { currentWeek } from "../curriculum/progress";
import { DrillCard } from "../drill/DrillCard";
import { allEvidence, record, useEvidence } from "../knowledge/evidence";
import { assess } from "../knowledge/model";
import { sourceOf } from "../lib/data";
import { History, Question } from "../review/Question";
import { reviewHistory } from "../review/queue";
import { focusList, removeFocus } from "./focus";
import { buildToday, type TodayItem } from "./session";

// Today: the one session to do (Brief 2, B). Weak concepts, due reviews and a few Which trick?
// items, about ten minutes, one at a time. What you miss comes back sooner.

const KIND: Record<TodayItem["kind"], string> = { fix: "Fix", review: "Review", drill: "Which trick?" };
const solutionSource = (p: Problem) => sourceOf(p.approaches.at(-1)!);

interface Props { onOpen: (slug: string) => void; onConcept: (id: string) => void; onHome: () => void }

export function Today({ onOpen, onConcept, onHome }: Props) {
  const log = useEvidence();
  const [session] = useState(() => {
    const all = allEvidence();
    const states = assess(all);
    return buildToday(all, states, currentWeek(states, all), PROBLEMS, CURRICULUM, solutionSource, focusList().map((f) => f.concept));
  });
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const shown = useRef(Date.now());
  useEffect(() => { document.title = "Today · Pillow"; }, []);
  const next = () => { setPicked(null); setI((x) => x + 1); shown.current = Date.now(); };
  const item = session[i];
  const done = i >= session.length;

  return (
    <main className="review today">
      <header className="map-top">
        <button type="button" className="glass-circle" onClick={onHome} aria-label="Back to Your Pillow">
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5" /></svg>
        </button>
        <div>
          <h1>Today</h1>
          <p className="map-sub">{!session.length ? "Nothing due" : done ? "Done for today" : `${i + 1} of ${session.length} · ${KIND[item.kind]}`}</p>
        </div>
      </header>

      {done ? (
        <section className="pl-result" aria-live="polite">
          {session.length ? (
            <>
              <p className="eyebrow">Done</p>
              <h2>{right} of {session.length} right</h2>
              <p className="pl-sub">What you got right comes back later; what you missed comes back sooner.</p>
            </>
          ) : (
            <>
              <p className="eyebrow">All caught up</p>
              <h2>Nothing due today</h2>
              <p className="pl-sub">Learn a new problem, and what you answer will come back here to keep.</p>
            </>
          )}
          <div className="pl-actions"><button type="button" className="btn-filled" onClick={onHome}>Back to Your Pillow</button></div>
        </section>
      ) : item.kind === "drill" ? (
        <DrillCard key={i} q={item.q} picked={picked} nextLabel={i === session.length - 1 ? "Finish" : "Next"} onNext={next} onPick={(k) => {
          if (picked !== null) return;
          setPicked(k);
          const c = item.q.choices[k];
          if (c.correct) setRight((r) => r + 1);
          record({ task: "drill", problem: item.q.slug, concepts: [item.q.concept], correct: c.correct, ms: Date.now() - shown.current, detail: `Which trick? ${item.q.title}` });
        }} />
      ) : (
        <Question key={i} q={item.q} picked={picked} onNext={next} onOpen={onOpen} onConcept={onConcept} onPick={(n, correct) => {
          setPicked(n);
          if (correct) setRight((r) => r + 1);
          record({ task: item.q.task, problem: item.q.problem, concepts: [item.q.concept], correct, detail: item.q.detail, review: true, ms: Date.now() - shown.current });
          // Something chosen from an interview leaves Today once it's answered right.
          if (correct && item.kind === "fix" && item.focus) removeFocus(item.q.concept);
        }} />
      )}
      {done && <History history={reviewHistory(log)} />}
    </main>
  );
}
