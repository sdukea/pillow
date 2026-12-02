import { useEffect, useMemo, useRef, useState } from "react";
import { CURRICULUM } from "../curriculum/curriculum";
import { currentWeek } from "../curriculum/progress";
import { allEvidence, record } from "../knowledge/evidence";
import { assess } from "../knowledge/model";
import { drillQuestion, pickDrills } from "./pick";

// "Which trick?": five problems, each named by its statement alone. Pick the technique, then see
// why. The skill an interview tests, practised on problems without a lesson yet.

export function Drill({ onHome }: { onHome: () => void }) {
  const [session] = useState(() => {
    const log = allEvidence();
    const states = assess(log);
    return pickDrills(CURRICULUM, log, states, currentWeek(states, log)).map((p) => drillQuestion(p, CURRICULUM, String(log.length)));
  });
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const shown = useRef(Date.now());
  useEffect(() => { document.title = "Which Trick? · Pillow"; }, []);
  const q = session[i];
  const pick = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    const c = q.choices[k];
    if (c.correct) setRight((r) => r + 1);
    record({ task: "drill", problem: q.slug, concepts: [q.concept], correct: c.correct, ms: Date.now() - shown.current, detail: `Which trick? ${q.title}` });
  };
  const next = () => { setPicked(null); setI(i + 1); shown.current = Date.now(); };
  const done = i >= session.length;
  const chosen = useMemo(() => (picked !== null && q ? q.choices[picked] : null), [picked, q]);

  return (
    <main className="review drill">
      <header className="map-top">
        <button type="button" className="glass-circle" onClick={onHome} aria-label="Back to search">
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5" /></svg>
        </button>
        <div><h1>Which Trick?</h1><p className="map-sub">{done ? "Done for now" : `${i + 1} of ${session.length}`}</p></div>
      </header>
      {done ? (
        <section className="pl-result" aria-live="polite">
          <p className="eyebrow">Done</p>
          <h2>{right} of {session.length} spotted</h2>
          <p className="pl-sub">Spotting the trick from the problem alone is what interviews test. The ones you missed come back sooner.</p>
          <div className="pl-actions"><button type="button" className="btn-filled" onClick={onHome}>Back to Pillow</button></div>
        </section>
      ) : (
        <section className="ask-card pl-card" aria-label="Which trick?">
          {/* The title can name the trick, so the statement stands alone until the answer is in. */}
          <p className="ask-prompt">{q.statement}</p>
          <p className="drill-ask">Which technique solves it?</p>
          <div className="ss-options">
            {q.choices.map((c, k) => (
              <button key={c.concept} type="button" disabled={picked !== null}
                className={`choice ${picked === null ? "" : c.correct ? "right" : k === picked ? "wrong" : "dim"}`}
                onClick={() => pick(k)}>{c.label}</button>
            ))}
          </div>
          {chosen && (
            <div className="pl-after" role="status">
              <p className={`ask-verdict ${chosen.correct ? "right" : "wrong"}`}>{chosen.correct ? "Spotted." : "Not this one."}</p>
              <p className="pl-explain">{q.why}</p>
              {q.trick && <p className="drill-trick"><strong>The trick:</strong> {q.trick}</p>}
              <p className="drill-links">This was <strong>{q.title}</strong>. <a href={q.url} target="_blank" rel="noreferrer">Try it on LeetCode ↗</a></p>
              <button type="button" className="btn-filled" onClick={next}>{i === session.length - 1 ? "Finish" : "Next"}</button>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
