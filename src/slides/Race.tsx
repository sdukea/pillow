import { useEffect, useMemo, useState } from "react";
import type { Arg } from "../../engine/tracer/types";
import { labelOf, parseInputs, toText } from "../content/inputs";
import type { Problem } from "../content/problems";
import { RACE_MS } from "./pace";
import { useTraces } from "./useTraces";

// The playground's race, folded into the compare slide: type your own input, and both approaches
// run on it in real Python, side by side, on one clock. The faster one finishes first.

export function Race({ problem }: { problem: Problem }) {
  const example = useMemo(() => problem.inputs.map((f, i) => toText(f, problem.example[i])), [problem]);
  const [texts, setTexts] = useState(example);
  const [args, setArgs] = useState<Arg[] | null>(null); // null: the example, already traced
  const [error, setError] = useState<string | null>(null);
  const traced = useTraces(problem, args);
  const steps = traced.lanes.map((l) => l.moments.length);
  const longest = Math.max(1, ...steps);
  const [t, setT] = useState(0); // 0..1 of the slower run
  const key = `${traced.status}|${steps.join(",")}|${JSON.stringify(args)}`;

  // Every new result starts the race again from the line.
  useEffect(() => {
    if (traced.status !== "ready") return;
    setT(0);
    const start = performance.now();
    let id = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / RACE_MS);
      setT(p);
      if (p < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [key, traced.status]);

  const edges = (problem.lesson?.edgeCases ?? []).slice(0, 2);
  const start = (next: string[]) => {
    const r = parseInputs(problem.inputs, next);
    if (!r.ok) { setError(r.message); return; }
    setError(null);
    setArgs(JSON.stringify(r.args) === JSON.stringify(problem.example) ? null : r.args);
  };
  const race = (e: React.FormEvent) => { e.preventDefault(); start(texts); };
  const pick = (edge: Arg[]) => { const next = problem.inputs.map((f, i) => toText(f, edge[i])); setTexts(next); start(next); };
  const message = error ?? (traced.status === "error" ? traced.message : traced.status === "running" ? "Running in Python…" : null);

  return (
    <section className="race" aria-label="Race them on your own input">
      <form className="race-input" onSubmit={race}>
        {problem.inputs.map((f, i) => (
          <label key={f.name} className="race-field">
            <span>{f.name}</span>
            <input value={texts[i]} onChange={(e) => setTexts((x) => x.map((v, k) => (k === i ? e.target.value : v)))}
              autoComplete="off" autoCapitalize="off" spellCheck={false} aria-label={`Input ${f.name}`} />
          </label>
        ))}
        <button type="submit" className="btn-filled">Race</button>
      </form>
      <div className={`race-lanes ${traced.status === "running" ? "busy" : ""}`}>
        {problem.approaches.map((a, i) => {
          const lane = traced.lanes[i];
          if (!lane) return null;
          const total = lane.moments.length;
          const at = Math.min(total, Math.round(t * longest));
          const done = at >= total;
          const returned = done ? lane.view(total - 1).returned : undefined;
          return (
            <div key={a.id} className={`race-lane ${done ? "done" : ""}`} aria-label={a.name}>
              <span className="race-name">{a.name}</span>
              <span className="ss-bar-track"><span className={`ss-bar ${i === 0 ? "slow" : "fast"}`} style={{ width: `${Math.max(2, (at / longest) * 100)}%`, transition: "none" }} /></span>
              <span className="race-count"><strong>{at}</strong> lines run{done && <> · <span className="race-done">✓ {returned ?? "done"}</span></>}</span>
            </div>
          );
        })}
      </div>
      {edges.length > 0 && (
        <p className="race-edges">Try an edge case:{" "}
          {edges.map((edge) => { const label = labelOf(problem.inputs, edge); return <button key={label} type="button" className="race-edge" onClick={() => pick(edge)}>{label}</button>; })}
        </p>
      )}
      <p className={`race-note ${error || traced.status === "error" ? "bad" : ""}`} role="status">{message ?? "Change the input and race them again."}</p>
    </section>
  );
}
