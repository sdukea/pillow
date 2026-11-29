import { useEffect, useMemo, useRef, useState } from "react";
import type { Prepared } from "../../engine/interpreter/viewmodel";
import type { Prediction } from "../content/lesson";
import { shuffledIndices } from "../learn/Learn";
import { STEP_MS } from "../learn/pace";
import { Canvas } from "../views/Canvas";
import { FitBox } from "./FitBox";
import { planSkips, type Skip, summaryText } from "./compress";
import { predictionMoment } from "./predict";

interface Props {
  prepared: Prepared;
  legend: { name: string; means: string }[];
  /** Big-O in interview words, e.g. "O(n²) time · O(1) extra space". Left out where it would answer a question still to come. */
  cost?: string;
  /** The question this run stops to ask (PILLOW_BRIEF 1.3–1.4). */
  predict?: Prediction;
  seed: string;
  /** Sum up repeated passes of a long run (PILLOW_BRIEF 1.6). */
  compress?: { line: number; summary: string };
  onAnswer?: (correct: boolean, ms: number) => void;
  onDone?: () => void;
}

/**
 * A run on a slide: the picture, one sentence for this step, and the controls. It plays by itself,
 * stops at its question, and after the answer waits on the explanation until the student continues:
 * a wrong answer never flashes past.
 */
export function RunPlayer({ prepared, legend, cost, predict, seed, compress, onAnswer, onDone }: Props) {
  const last = prepared.moments.length - 1;
  const askAt = useMemo(() => (predict ? predictionMoment(prepared, predict) : -1), [prepared, predict]);
  const order = useMemo(() => (predict ? shuffledIndices(predict.choices.length, `${seed}:predict`) : []), [predict, seed]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [picked, setPicked] = useState<number | null>(null);
  const [resumed, setResumed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [summary, setSummary] = useState<Skip | null>(null);
  const skips = useMemo(() => (compress && !expanded ? planSkips(prepared, compress.line, askAt >= 0 ? [askAt] : []) : []), [prepared, compress, expanded, askAt]);
  /** One step forward, jumping over a summarised stretch (and saying so). */
  const forward = (i: number) => {
    const s = skips.find((k) => k.from === i + 1);
    setSummary(s ?? null);
    return s ? s.to : i + 1;
  };
  const shownAt = useRef(0);
  const reported = useRef(false);
  const asking = askAt >= 0 && index >= askAt && picked === null;
  const explaining = picked !== null && !resumed;
  const held = asking || explaining;
  const done = index >= last;
  const stopAt = askAt >= 0 && !resumed ? askAt : last;

  useEffect(() => {
    if (!playing || done || held) return;
    // A summary stays up a little longer, so it can be read.
    const t = setTimeout(() => setIndex((i) => Math.min(stopAt, forward(i))), summary ? STEP_MS * 2 : STEP_MS);
    return () => clearTimeout(t);
  }, [playing, done, held, index, stopAt, skips, summary]);
  useEffect(() => { if (asking) shownAt.current = Date.now(); }, [asking]);
  useEffect(() => { if (done && !reported.current) { reported.current = true; onDone?.(); } }, [done, onDone]);

  const view = prepared.view(index);
  const go = (to: number) => {
    setPlaying(false);
    if (to === index + 1) { setIndex(Math.min(stopAt, forward(index))); return; }
    const back = skips.find((k) => summary && k.to === index);
    setSummary(null);
    setIndex(Math.max(0, Math.min(stopAt, back ? back.from - 1 : to)));
  };
  const pick = (i: number) => {
    setPicked(i);
    onAnswer?.(!!predict!.choices[i].correct, Date.now() - shownAt.current);
  };
  const choice = picked !== null ? predict!.choices[picked] : null;

  return (
    <div className="run-slide">
      {cost && <p className="run-cost">{cost}</p>}
      {legend.length > 0 && (
        <p className="run-legend">{legend.slice(0, 3).map((l) => <span key={l.name}><code>{l.name}</code> {l.means}</span>)}</p>
      )}
      <FitBox className="run-canvas"><Canvas views={view.views} /></FitBox>
      {asking ? (
        <div className="run-ask" role="group" aria-label="Question">
          <p className="run-ask-q">{predict!.ask}</p>
          <div className="run-ask-choices">
            {order.map((i) => <button key={i} type="button" className="choice" onClick={() => pick(i)}>{predict!.choices[i].text}</button>)}
          </div>
        </div>
      ) : explaining ? (
        <div className={`run-why ${choice!.correct ? "right" : "wrong"}`} role="status">
          <p><strong>{choice!.correct ? "Right." : "Not quite."}</strong> {predict!.why}</p>
          <button type="button" className="btn-filled" onClick={() => { setResumed(true); setPlaying(true); }}>Continue</button>
        </div>
      ) : (
        <>
          <p className="run-say" aria-live="polite">
            {summary && compress ? <><span className="run-summary">{summaryText(compress.summary, summary)}</span> <button type="button" className="link" onClick={() => { setExpanded(true); setSummary(null); }}>Show every step</button></>
              : view.narration ?? (index === 0 ? "Here’s the input, before anything runs." : " ")}
          </p>
          <div className="stepper" role="toolbar" aria-label="Step through the run">
            <button type="button" className="step-btn" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Step back">‹</button>
            <button type="button" className="step-btn play" onClick={() => (done ? (setIndex(0), setPlaying(true)) : setPlaying((p) => !p))} aria-label={done ? "Replay" : playing ? "Pause" : "Play"}>
              {done ? "↻" : playing ? "❚❚" : "▶"}
            </button>
            <button type="button" className="step-btn" onClick={() => go(index + 1)} disabled={done || index >= stopAt} aria-label="Step forward">›</button>
            <span className="step-count">{index + 1} / {last + 1}</span>
          </div>
        </>
      )}
    </div>
  );
}
