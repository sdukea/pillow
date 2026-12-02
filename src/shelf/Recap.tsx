import { useEffect, useMemo } from "react";
import type { Problem } from "../content/problems";
import { preparedFor } from "../lib/data";
import { predictionMoment } from "../slides/predict";
import { Canvas } from "../views/Canvas";
import { useWords } from "./words";

// A 60-second recap from the shelf (Brief 2, B): the trick, the one frame of the fast solution's run
// that shows it working, how to spot it, and the student's own words. The full lesson is one tap on.

export function Recap({ problem, onLesson, onHome }: { problem: Problem; onLesson: () => void; onHome: () => void }) {
  const lesson = problem.lesson!;
  const fast = problem.approaches.at(-1)!;
  const words = useWords()[problem.slug] ?? {};
  const frame = useMemo(() => {
    const prepared = preparedFor(problem, fast);
    const n = prepared.moments.length;
    const predict = lesson.approaches[fast.id].predict;
    const at = predict ? predictionMoment(prepared, predict) : -1;
    const index = at >= 0 ? Math.min(n - 1, at + 1) : Math.floor(n / 2);
    return prepared.view(index);
  }, [problem, fast, lesson]);
  useEffect(() => { document.title = `${problem.title} recap · Pillow`; }, [problem]);

  return (
    <main className="recap">
      <header className="map-top">
        <button type="button" className="glass-circle" onClick={onHome} aria-label="Back to Your Pillow">
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5" /></svg>
        </button>
        <div><h1>{problem.title}</h1><p className="map-sub">Recap · {fast.name}</p></div>
      </header>
      <section className="recap-card">
        <p className="planned-label">The trick</p>
        <p className="recap-trick">{lesson.card.trick}</p>
        <figure className="recap-frame" aria-label="The fast solution at work">
          <Canvas views={frame.views} />
          {frame.narration && <figcaption>{frame.narration}</figcaption>}
        </figure>
        <p className="planned-spot"><strong>Spot it:</strong> {lesson.card.recognize}</p>
        {words.keyLine && <p className="planned-spot"><strong>Your key line:</strong> <code>{words.keyLine}</code></p>}
        {words.explanation && <p className="planned-spot"><strong>In your words:</strong> {words.explanation}</p>}
      </section>
      <div className="pl-actions"><button type="button" className="btn-filled" onClick={onLesson}>Open the full lesson</button></div>
    </main>
  );
}
