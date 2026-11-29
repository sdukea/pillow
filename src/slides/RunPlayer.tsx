import { useEffect, useRef, useState } from "react";
import type { Prepared } from "../../engine/interpreter/viewmodel";
import { STEP_MS } from "../learn/pace";
import { Canvas } from "../views/Canvas";
import { FitBox } from "./FitBox";

/** A run on a slide: the picture, one sentence for this step, and the controls. It plays by itself. */
export function RunPlayer({ prepared, legend, onDone }: { prepared: Prepared; legend: { name: string; means: string }[]; onDone?: () => void }) {
  const last = prepared.moments.length - 1;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const done = index >= last;
  const reported = useRef(false);

  useEffect(() => {
    if (!playing || done) return;
    const t = setTimeout(() => setIndex((i) => Math.min(last, i + 1)), STEP_MS);
    return () => clearTimeout(t);
  }, [playing, done, index, last]);
  useEffect(() => { if (done && !reported.current) { reported.current = true; onDone?.(); } }, [done, onDone]);

  const view = prepared.view(index);
  const go = (to: number) => { setPlaying(false); setIndex(Math.max(0, Math.min(last, to))); };
  return (
    <div className="run-slide">
      {legend.length > 0 && (
        <p className="run-legend">{legend.slice(0, 3).map((l) => <span key={l.name}><code>{l.name}</code> {l.means}</span>)}</p>
      )}
      <FitBox className="run-canvas"><Canvas views={view.views} /></FitBox>
      <p className="run-say" aria-live="polite">{view.narration ?? (index === 0 ? "Here’s the input, before anything runs." : " ")}</p>
      <div className="stepper" role="toolbar" aria-label="Step through the run">
        <button type="button" className="step-btn" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Step back">‹</button>
        <button type="button" className="step-btn play" onClick={() => (done ? (setIndex(0), setPlaying(true)) : setPlaying((p) => !p))} aria-label={done ? "Replay" : playing ? "Pause" : "Play"}>
          {done ? "↻" : playing ? "❚❚" : "▶"}
        </button>
        <button type="button" className="step-btn" onClick={() => go(index + 1)} disabled={done} aria-label="Step forward">›</button>
        <span className="step-count">{index + 1} / {last + 1}</span>
      </div>
    </div>
  );
}
