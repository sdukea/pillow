import { useEffect, useMemo, useRef, useState } from "react";
import { labelOf } from "../content/inputs";
import type { TryFirst as TryFirstSpec } from "../content/lesson";
import type { Problem } from "../content/problems";
import type { DrillQuestion } from "../drill/pick";
import { displayName } from "../knowledge/concepts";
import { record } from "../knowledge/evidence";
import { shuffledIndices } from "../lib/shuffle";
import { saveWords, useWords } from "../shelf/words";
import { Shape } from "../home/Cushions";
import { taughtBy } from "./slides";

// The three beats Brief 2 (Phase C) adds to every lesson: try it first, say it back, and a twin.

/** The first input as things to tap: a list's numbers, a string's characters, a linked list's nodes. */
function chipsOf(problem: Problem): string[] {
  const a = problem.example[0];
  if (a?.kind === "value") {
    if (typeof a.value === "string") return [...a.value];
    if (Array.isArray(a.value)) return a.value.map(String);
  }
  if (a?.kind === "linked_list") return a.values.map(String);
  return [];
}

/**
 * Try it first: one action on the example before any method, then "how did you do it?". Never
 * graded and never blocks: it's there so the obvious way answers a question the student already has.
 */
export function TryFirst({ problem, tf, warm = false }: { problem: Problem; tf: TryFirstSpec; warm?: boolean }) {
  const chips = useMemo(() => chipsOf(problem), [problem]);
  const linked = problem.example[0]?.kind === "linked_list";
  const rest = problem.inputs.length > 1 ? labelOf(problem.inputs.slice(1), problem.example.slice(1)) : "";
  const [taps, setTaps] = useState<number[]>(() => (warm && tf.tap) || []); // warm: already done by hand
  const [choice, setChoice] = useState<number | null>(null);
  const [strategy, setStrategy] = useState<number | null>(null);
  const [skipped, setSkipped] = useState(false);
  const attempted = tf.tap ? taps.length >= tf.tap.length : choice !== null;
  const right = tf.tap ? attempted && tf.tap.every((i) => taps.includes(i)) : choice === tf.answer;
  if (skipped) return null;
  const tap = (i: number) => {
    if (attempted) return;
    setTaps((t) => (t.includes(i) ? t.filter((x) => x !== i) : [...t, i]));
  };
  return (
    <div className="ss-tryfirst">
      <p className="ss-tf-ask">{warm ? "The pillows again, with new numbers:" : tf.ask}</p>
      {tf.tap ? (
        <div className={`ss-tf-chips ${linked ? "linked" : ""}`} role="group" aria-label="The example: tap to answer">
          {chips.map((c, i) => (
            <span key={i} className="ss-tf-cell">
              {linked && i > 0 && <span className="ss-tf-arrow" aria-hidden="true">→</span>}
              <button type="button" disabled={attempted} aria-pressed={taps.includes(i)}
                className={`ss-tf-chip ${taps.includes(i) ? "on" : ""} ${attempted && tf.tap!.includes(i) ? "right" : ""}`}
                onClick={() => tap(i)}>{c}</button>
            </span>
          ))}
          {rest && <span className="ss-tf-rest">{rest}</span>}
        </div>
      ) : (
        <div className="ss-options ss-tf-choices">
          {tf.choices!.map((c, i) => (
            <button key={c} type="button" disabled={attempted} className={`choice ${!attempted ? "" : i === tf.answer ? "right" : i === choice ? "wrong" : "dim"}`} onClick={() => setChoice(i)}>{c}</button>
          ))}
        </div>
      )}
      {attempted ? (
        <div className="ss-tf-after" role="status">
          <p className="ss-tf-reveal"><strong>{warm ? "Same idea." : right ? "That’s it." : "Not quite."}</strong> {tf.reveal}</p>
          {strategy === null ? (
            <>
              <p className="ss-tf-ask">How did you do it?</p>
              <div className="ss-tf-strategies">
                {tf.strategies.map((st, i) => <button key={st} type="button" className="ss-chip" onClick={() => setStrategy(i)}>{st}</button>)}
              </div>
            </>
          ) : (
            <p className="ss-tf-next">Next, watch a computer do it the obvious way, step by step.</p>
          )}
        </div>
      ) : (
        <button type="button" className="link ss-tf-skip" onClick={() => setSkipped(true)}>Skip</button>
      )}
    </div>
  );
}

const RATINGS = [["same", "Same idea"], ["partly", "Partly"], ["missed", "Missed it"]] as const;

/**
 * Say it back: one sentence in the student's own words, shown next to the official trick, then
 * rated by them. Their sentence goes on their shelf card. Self-rated, so never graded or blocking.
 */
export function SayItBack({ problem }: { problem: Problem }) {
  const lesson = problem.lesson!;
  const saved = useWords()[problem.slug];
  const [text, setText] = useState(saved?.explanation ?? "");
  const [shown, setShown] = useState(!!saved?.rating);
  const [rated, setRated] = useState<string | null>(saved?.rating ?? null);
  const learned = taughtBy(problem).filter((c) => !["arrays", "loops"].includes(c)).map(displayName).join(" · ");
  if (!shown) {
    return (
      <form className="ss-say" onSubmit={(e) => { e.preventDefault(); setShown(true); }}>
        <label className="sr-only" htmlFor="say-it">Your explanation, in one sentence</label>
        <textarea id="say-it" className="ss-say-input" rows={2} maxLength={280} value={text} onChange={(e) => setText(e.target.value)}
          placeholder="Instead of …, I …" />
        <div className="ss-say-actions">
          <button type="submit" className="btn-filled" disabled={!text.trim()}>Compare with the trick</button>
          <button type="button" className="link" onClick={() => setShown(true)}>Skip: show me the trick</button>
        </div>
      </form>
    );
  }
  return (
    <div className="ss-say">
      {text.trim() && <p className="ss-say-yours"><span>You said</span> {text.trim()}</p>}
      <p className="ss-say-trick"><span>The trick</span> {lesson.card.trick}</p>
      {text.trim() && !rated && (
        <div className="ss-say-rate" role="group" aria-label="How close is yours?">
          <span>How close is yours?</span>
          {RATINGS.map(([id, label]) => (
            <button key={id} type="button" className="ss-chip" onClick={() => { setRated(id); saveWords(problem.slug, { explanation: text, rating: id }); }}>{label}</button>
          ))}
        </div>
      )}
      {(rated || !text.trim()) && (
        <>
          {rated && <p className="ss-saved">{rated === "missed" ? "Saved. Next time, start from the trick above." : "Saved to your shelf, in your words."}</p>}
          <p className="ss-spot"><span>Spot it when</span> {lesson.card.recognize}</p>
          <p className="ss-learned"><span>You just learned</span> {learned}</p>
        </>
      )}
    </div>
  );
}

/**
 * The twin: a near-identical roadmap problem, never seen. Name its technique, then pick its key
 * line. Right answers here are transfer evidence: the trick used on a different problem.
 */
export function TwinSlide({ problem, onOpen, onAnswered }: { problem: Problem; onOpen?: (slug: string) => void; onAnswered: () => void }) {
  const twin = problem.lesson!.twin!;
  const [q, setQ] = useState<DrillQuestion | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [line, setLine] = useState<number | null>(null);
  const shown = useRef(Date.now());
  useEffect(() => {
    let live = true;
    Promise.all([import("../curriculum/curriculum"), import("../drill/pick")]).then(([c, d]) => {
      const p = c.CURRICULUM.find((x) => x.slug === twin.slug);
      if (live && p) setQ(d.drillQuestion(p, c.CURRICULUM, problem.slug));
    });
    return () => { live = false; };
  }, [twin.slug, problem.slug]);
  const lines = useMemo(() => [twin.keyLine.right, ...twin.keyLine.wrong], [twin]);
  const order = useMemo(() => shuffledIndices(lines.length, `${problem.slug}:twin`), [lines.length, problem.slug]);
  if (!q) return <div className="ss-twin" aria-busy="true" />;
  const chosen = picked !== null ? q.choices[picked] : null;
  const pickTechnique = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    record({ task: "drill", problem: q.slug, concepts: [q.concept], correct: q.choices[k].correct, ms: Date.now() - shown.current, detail: `Twin of ${problem.title}: which trick for ${q.title}?` });
    shown.current = Date.now();
  };
  const pickLine = (n: number) => {
    if (line !== null) return;
    setLine(n);
    onAnswered();
    record({ task: "recall", problem: q.slug, concepts: [q.concept], correct: n === 0, ms: Date.now() - shown.current, detail: `Twin of ${problem.title}: the key line of ${q.title}` });
  };
  return (
    <div className="ss-twin">
      <p className="ss-twin-statement">{q.statement}</p>
      {!chosen ? (
        <>
          <p className="drill-ask">Which technique solves it?</p>
          <div className="ss-options">
            {q.choices.map((c, k) => <button key={c.concept} type="button" className="choice" onClick={() => pickTechnique(k)}>{c.label}</button>)}
          </div>
        </>
      ) : (
        <p className={`ss-reply ${chosen.correct ? "right" : "wrong"}`}><strong>{chosen.correct ? "Yes." : "Not this one."}</strong> {q.why}</p>
      )}
      {chosen && (
        <>
          <p className="drill-ask">{twin.keyLine.ask}</p>
          <div className="ss-options ss-twin-lines">
            {order.map((n) => (
              <button key={n} type="button" disabled={line !== null}
                className={`choice rv-line ${line === null ? "" : n === 0 ? "right" : n === line ? "wrong" : "dim"}`}
                onClick={() => pickLine(n)}><code>{lines[n]}</code></button>
            ))}
          </div>
        </>
      )}
      {line !== null && (
        <div role="status" className="ss-twin-after">
          {q.trick && <p className="ss-spot"><span>The trick</span> {q.trick}</p>}
          <p className="ss-saved ss-landed">
            <span className="cushion landed" aria-hidden="true"><Shape /><span>✓</span></span>
            {problem.title} is on your shelf. {onOpen && <button type="button" className="link" onClick={() => onOpen(q.slug)}>See {q.title}</button>}
          </p>
        </div>
      )}
    </div>
  );
}
