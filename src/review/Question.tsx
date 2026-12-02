import { useMemo } from "react";
import { PROBLEMS } from "../content/problems";
import { conceptById, type ConceptId, displayName } from "../knowledge/concepts";
import type { Evidence } from "../knowledge/evidence";
import { shuffledIndices } from "../lib/shuffle";
import { conceptsOf } from "../map/KnowledgeMap";
import { KIND_LABEL, type ReviewQuestion } from "./questions";

// One review question: the kind of question until it's answered (the concept's name is often the
// answer), then a verdict, and after a miss the refresher for exactly what was asked.

const fmtDate = (t: number) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" });

export function Question({ q, picked, onPick, onNext, onOpen, onConcept }: {
  q: ReviewQuestion; picked: number | null; onPick: (i: number, correct: boolean) => void; onNext: () => void;
  onOpen: (slug: string) => void; onConcept: (id: string) => void;
}) {
  const order = useMemo(() => shuffledIndices(q.choices.length, `${q.concept}:${q.kind}:${q.prompt}`), [q]);
  const answered = picked !== null;
  const correct = answered && q.choices[order[picked]].correct;
  const c = conceptById.get(q.concept)!;
  const practise = PROBLEMS.find((p) => conceptsOf(p).includes(q.concept as ConceptId));
  return (
    <section className="ask-card pl-card" aria-label="Review question">
      {/* The concept's name is often the answer, so it appears only once the question is answered. */}
      <p className="rv-kind">{answered ? `${displayName(c)} · ${KIND_LABEL[q.kind]}` : KIND_LABEL[q.kind]}</p>
      <p className="ask-prompt">{q.prompt}</p>
      {q.code && <pre className="rv-code" aria-label="The solution so far"><code>{q.code.join("\n")}</code></pre>}
      <div className={`ask-choices ${q.code ? "rv-lines" : ""}`} role="group">
        {order.map((n, k) => (
          <button key={q.choices[n].label} type="button" disabled={answered}
            className={`choice ${q.code ? "rv-line" : ""} ${!answered ? "" : q.choices[n].correct ? "right" : k === picked ? "wrong" : "dim"}`}
            onClick={() => onPick(k, q.choices[n].correct)}>
            {q.choices[n].label}
          </button>
        ))}
      </div>
      {answered && (
        <div className="pl-after" role="status">
          <p className={`ask-verdict ${correct ? "right" : "wrong"}`}>{correct ? "Remembered." : "Not this time. Here’s the refresher:"}</p>
          {!correct && (
            <div className="rv-refresh">
              <p className="rv-means">{q.refresher.title}</p>
              <ul className="facts">{q.refresher.lines.map((f) => <li key={f}>{f}</li>)}</ul>
              <p className="rv-actions">
                <button type="button" className="link" onClick={() => onConcept(c.id)}>Open its card</button>
                {practise && <> · <button type="button" className="link" onClick={() => onOpen(practise.slug)}>Practise with {practise.title}</button></>}
              </p>
            </div>
          )}
          <button type="button" className="btn btn-filled" onClick={onNext}>Continue</button>
        </div>
      )}
    </section>
  );
}


export function History({ history }: { history: Evidence[] }) {
  if (!history.length) return null;
  return (
    <section className="rv-history" aria-labelledby="rv-history-title">
      <h2 id="rv-history-title">Past reviews</h2>
      <ul className="evidence">
        {history.map((e, k) => (
          <li key={k}>
            <span className={`ev-mark ${e.correct ? "right" : "wrong"}`} aria-label={e.correct ? "right" : "wrong"}>{e.correct ? "✓" : "✗"}</span>
            <span className="ev-detail">{displayName(e.concepts[0])}: {e.detail.replace(/^Review: /, "")}</span>
            <span className="ev-where">{fmtDate(e.at)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
