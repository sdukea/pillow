import type { DrillQuestion } from "./pick";

// One Which trick? question: the statement alone (the title can name the trick), four techniques,
// then why, the trick itself, and which problem it was.

export function DrillCard({ q, picked, onPick, onNext, nextLabel = "Continue" }: {
  q: DrillQuestion; picked: number | null; onPick: (k: number) => void; onNext: () => void; nextLabel?: string;
}) {
  const chosen = picked !== null ? q.choices[picked] : null;
  return (
    <section className="ask-card pl-card" aria-label="Which trick?">
      <p className="rv-kind">Which trick?</p>
      <p className="ask-prompt">{q.statement}</p>
      <p className="drill-ask">Which technique solves it?</p>
      <div className="ss-options">
        {q.choices.map((c, k) => (
          <button key={c.concept} type="button" disabled={picked !== null}
            className={`choice ${picked === null ? "" : c.correct ? "right" : k === picked ? "wrong" : "dim"}`}
            onClick={() => onPick(k)}>{c.label}</button>
        ))}
      </div>
      {chosen && (
        <div className="pl-after" role="status">
          <p className={`ask-verdict ${chosen.correct ? "right" : "wrong"}`}>{chosen.correct ? "Spotted." : "Not this one."}</p>
          <p className="pl-explain">{q.why}</p>
          {q.trick && <p className="drill-trick"><strong>The trick:</strong> {q.trick}</p>}
          <p className="drill-links">This was <strong>{q.title}</strong>. <a href={q.url} target="_blank" rel="noreferrer">Try it on LeetCode ↗</a></p>
          <button type="button" className="btn-filled" onClick={onNext}>{nextLabel}</button>
        </div>
      )}
    </section>
  );
}
