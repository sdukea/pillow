import { useEffect, useMemo, useRef, useState } from "react";
import { CURRICULUM, relatedProblems } from "../curriculum/curriculum";
import { drillQuestion, titleGivesAway } from "../drill/pick";
import { STATEMENTS } from "../drill/statements";
import { TRICKS } from "../drill/tricks";
import { conceptById, displayName } from "../knowledge/concepts";
import { record } from "../knowledge/evidence";
import { markSolved, useLeetCode } from "../leetcode/store";

// A roadmap problem without a lesson yet (PILLOW_BRIEF 5.1): never a dead end. If there's a
// statement, it asks "Which trick?" first, then shows the pattern, how to spot it, and the closest
// lesson to learn it from, with a link to practise on LeetCode.

interface Props { slug: string; /** On to the next problem in a LeetCode plan. */ onNext: () => void; onOpen: (slug: string) => void; onHome: () => void; notFound: () => React.ReactNode }

export function Planned({ slug, onNext, onOpen, onHome, notFound }: Props) {
  const p = CURRICULUM.find((x) => x.slug === slug);
  const statement = STATEMENTS[slug];
  // Asking "which trick?" on a page titled "Binary Search" tests nothing, so those just show it.
  const q = useMemo(() => (p && statement && !titleGivesAway(p) ? drillQuestion(p, CURRICULUM) : null), [p, statement]);
  const [picked, setPicked] = useState<number | null>(null);
  const shown = useRef(Date.now());
  useEffect(() => { if (p) document.title = `${p.title} · Pillow`; }, [p]);
  if (!p) return <>{notFound()}</>;
  const closest = relatedProblems(slug, 8).find((r) => r.lesson === "built");
  const concept = conceptById.get(p.primary)!;
  const revealed = !q || picked !== null;
  const plan = useLeetCode();
  const inPlan = !!plan?.goal && !plan.done.includes(slug);
  const pick = (k: number) => {
    if (picked !== null || !q) return;
    setPicked(k);
    record({ task: "drill", problem: slug, concepts: [p.primary], correct: q.choices[k].correct, ms: Date.now() - shown.current, detail: `Which trick? ${p.title}` });
  };
  return (
    <main className="review planned">
      <header className="map-top">
        <button type="button" className="glass-circle" onClick={onHome} aria-label="Back to Pillow">
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5" /></svg>
        </button>
        <div><h1>{p.title}</h1><p className="map-sub">{p.difficulty} · week {p.week} · lesson coming</p></div>
      </header>

      <section className="pl-card ask-card">
        {statement ? <p className="ask-prompt">{statement}</p> : <p className="ask-prompt">This one isn’t written up in Pillow yet. Here’s what it practises.</p>}
        {q && (
          <>
            <p className="drill-ask">Which technique solves it?</p>
            <div className="ss-options">
              {q.choices.map((c, k) => (
                <button key={c.concept} type="button" disabled={picked !== null}
                  className={`choice ${picked === null ? "" : c.correct ? "right" : k === picked ? "wrong" : "dim"}`}
                  onClick={() => pick(k)}>{c.label}</button>
              ))}
            </div>
          </>
        )}
        {revealed && (
          <div className="planned-reveal" role="status">
            {/* The trick is the insight, not the technique's name. Where none is written yet, say it's the technique. */}
            {TRICKS[slug] ? (
              <>
                <p className="planned-label">The trick</p>
                <p className="planned-trick">{TRICKS[slug]}</p>
                <p className="planned-spot"><strong>Technique:</strong> {displayName(p.primary)}</p>
              </>
            ) : (
              <>
                <p className="planned-label">The technique</p>
                <p className="planned-trick">{displayName(p.primary)}</p>
              </>
            )}
            <p className="planned-spot"><strong>Spot it when:</strong> {concept.useWhen}</p>
          </div>
        )}
      </section>

      {revealed && closest && (
        <button type="button" className="next-row" onClick={() => onOpen(closest.slug)}>
          <span className="next-kind">Learn it</span>
          <span className="next-title">{closest.title}</span>
          <span className="next-why">The closest lesson: it teaches {displayName(closest.concepts.find((c) => p.concepts.includes(c)) ?? closest.primary)}.</span>
        </button>
      )}
      <p className="drill-links"><a href={p.url} target="_blank" rel="noreferrer">Practise {p.title} on LeetCode ↗</a></p>
      {/* Their word moves the plan on; it is never evidence (ADR 0027). */}
      {inPlan && <div className="pl-actions"><button type="button" className="btn-filled" onClick={() => { markSolved(slug); onNext(); }}>I solved it: next</button></div>}
    </main>
  );
}
