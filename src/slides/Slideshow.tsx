import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { prepare } from "../../engine/interpreter/viewmodel";
import type { Problem } from "../content/problems";
import { type ConceptId } from "../knowledge/concepts";
import { record } from "../knowledge/evidence";
import { misconceptionById } from "../knowledge/misconceptions";
import { complexityFor } from "../knowledge/questions";
import { shuffledIndices } from "../lib/shuffle";
import { inputPicture } from "./pace";
import { growthOf, preparedFor, sourceOf } from "../lib/data";
import { saveNote } from "../lib/notes";
import { saveWords } from "../shelf/words";
import { pythonReady, traceLive } from "../lib/live";
import { asGoodAs, buildCases, checkableOf, checkSolution, measureGrowth, type Runner, starter } from "../solve/check";
import { Editor } from "../solve/Solve";
import { Canvas } from "../views/Canvas";
import { recordSlide } from "../stats/activity";
import { FitBox } from "./FitBox";
import { gradeRecall } from "./recall";
import { diagnose } from "./diagnose";
import { Parsons } from "./Parsons";
import { Race } from "./Race";
import { RunPlayer } from "./RunPlayer";
import { type Ask, buildSlides, buildsOn, type Slide, taughtBy } from "./slides";
import { displayName } from "../knowledge/concepts";

// A problem as a slideshow (ADR 0020): one screen that never scrolls, one aha per slide, and on
// every slide a few questions the student can tap to ask.

interface Props { problem: Problem; onHome: () => void; onOpen?: (slug: string) => void }

export function Slideshow({ problem, onHome, onOpen }: Props) {
  const slides = useMemo(() => buildSlides(problem), [problem]);
  const [at, setAt] = useState(0);
  const [asked, setAsked] = useState<Ask | null>(null);
  const slide = slides[at];
  // Slides with a question can't be skipped (ADR 0021): forward movement stops at the first one
  // not yet answered. Going back is always allowed.
  const gated = useMemo(() => new Set(slides.flatMap((s, i) => (hasQuestion(problem, s.kind) ? [i] : []))), [slides, problem]);
  const [answered, setAnswered] = useState<Set<number>>(() => new Set());
  const pending = [...gated].sort((a, b) => a - b).find((i) => !answered.has(i));
  const furthest = pending ?? slides.length - 1;
  const go = useCallback((to: number) => { setAsked(null); setAt(Math.max(0, Math.min(slides.length - 1, furthest, to))); }, [slides.length, furthest]);
  const markAnswered = useCallback(() => setAnswered((a) => new Set(a).add(at)), [at]);

  useEffect(() => { document.title = `${problem.title} · Pillow`; }, [problem]);
  useEffect(() => { if (slide.kind === "keep") saveNote(problem); }, [slide.kind, problem]);
  useEffect(() => { recordSlide({ problem: problem.slug, slide: slide.kind, index: at, of: slides.length }); }, [problem.slug, slide.kind, at, slides.length]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.("textarea, input");
      if (typing) return;
      if (e.key === "ArrowRight") go(at + 1); // stops at an unanswered question, like Next
      else if (e.key === "ArrowLeft") go(at - 1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [at, go]);

  const last = at === slides.length - 1;
  return (
    <div className={`slideshow kind-${slide.kind}`}>
      <header className="ss-top">
        <button type="button" className="glass-circle" onClick={onHome} aria-label="Back to Your Pillow">
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5" /></svg>
        </button>
        <ol className="ss-dots" aria-label={`Slide ${at + 1} of ${slides.length}`}>
          {slides.map((s, i) => (
            <li key={s.kind}><button type="button" className={i === at ? "on" : i < at ? "seen" : ""} aria-label={`Slide ${i + 1}: ${s.eyebrow}`} aria-current={i === at ? "step" : undefined} disabled={i > furthest} onClick={() => go(i)} /></li>
          ))}
        </ol>
      </header>

      <main className="ss-slide" key={slide.kind} aria-label={slide.eyebrow}>
        <p className="ss-eyebrow">{slide.eyebrow}</p>
        <h1 className="ss-title">{slide.title}</h1>
        <div className="ss-body"><SlideBody slide={slide} problem={problem} onOpen={onOpen} onAnswered={markAnswered} /></div>
      </main>

      <section className="ss-asks" aria-label="Ask about this slide">
        {asked ? (
          <div className="ss-answer" role="status">
            <p className="ss-answer-q">{asked.q}</p>
            {asked.visual?.kind === "hashing" && <HashFrames keyValue={asked.visual.key} />}
            <p className="ss-answer-a">{asked.a}</p>
            <button type="button" className="link" onClick={() => setAsked(null)}>Ask something else</button>
          </div>
        ) : (
          <div className="ss-chips">
            {slide.asks.map((a) => <button key={a.q} type="button" className="ss-chip" onClick={() => setAsked(a)}>{a.q}</button>)}
          </div>
        )}
      </section>

      <footer className="ss-nav">
        <button type="button" className="btn-gray" onClick={() => go(at - 1)} disabled={at === 0}>Back</button>
        <span className="ss-count">{at + 1} / {slides.length}</span>
        <button type="button" className="btn-filled" disabled={at >= furthest && !last} onClick={() => (last ? onHome() : go(at + 1))}>{last ? "Done" : at >= furthest ? "Answer First" : "Next"}</button>
      </footer>
    </div>
  );
}

/** Whether a slide asks a question that must be answered before moving on. */
function hasQuestion(problem: Problem, kind: Slide["kind"]): boolean {
  const lesson = problem.lesson!;
  if (kind === "slow") return !!lesson.approaches[problem.approaches[0].id].predict;
  if (kind === "fast") return !!lesson.approaches[problem.approaches.at(-1)!.id].predict;
  if (kind === "waste") return !!complexityFor(problem, problem.approaches[0].id);
  return kind === "aha" || kind === "try";
}

function SlideBody({ slide, problem, onOpen, onAnswered }: { slide: Slide; problem: Problem; onOpen?: (slug: string) => void; onAnswered: () => void }) {
  const lesson = problem.lesson!;
  const slowA = problem.approaches[0], fastA = problem.approaches.at(-1)!;
  const exposure = (approachId: string) => () => {
    record({ task: "exposure", problem: problem.slug, approach: approachId, concepts: lesson.approaches[approachId].concepts, detail: "watched it run" });
  };
  switch (slide.kind) {
    case "problem": {
      const picture = prepare(preparedFor(problem, slowA).trace, inputPicture(problem)).view(0).views;
      const first = buildsOn(problem);
      return (
        <>
          <FitBox className="ss-visual"><Canvas views={picture} /></FitBox>
          {first.length > 0 && <p className="ss-builds">Builds on: {first.map(displayName).join(", ")}</p>}
        </>
      );
    }
    case "slow":
    case "fast": {
      const a = slide.kind === "slow" ? slowA : fastA;
      const al = lesson.approaches[a.id];
      return (
        <RunPlayer
          prepared={preparedFor(problem, a)} legend={al.legend}
          // The slow way's cost is the answer to the next slide's question: it's shown there, after the answer.
          cost={slide.kind === "fast" ? costOf(al.complexity) : undefined} predict={al.predict} seed={`${problem.slug}:${a.id}`} compress={al.compress}
          onDone={exposure(a.id)}
          onAnswer={(correct, ms) => { onAnswered(); record({ task: "predict", problem: problem.slug, approach: a.id, concepts: al.predict!.concepts, correct, ms, detail: al.predict!.ask.replace(/[.?]$/, "") }); }}
        />
      );
    }
    case "waste": return <Waste problem={problem} onAnswered={onAnswered} />;
    case "aha": return <Aha problem={problem} onAnswered={onAnswered} />;
    case "compare": return <Compare problem={problem} />;
    case "try": return <Try problem={problem} onAnswered={onAnswered} />;
    case "keep": return <Keep problem={problem} onOpen={onOpen} />;
  }
}

/**
 * How a hash map finds a key in one step, in three frames: the key, its hash modulo the table size,
 * and the bucket it lands in. Small integers hash to themselves in Python, so the numbers are exact;
 * a letter's hash changes between runs, so it's shown as "some big number".
 */
function HashFrames({ keyValue }: { keyValue: number | string }) {
  const SIZE = 8;
  const numeric = typeof keyValue === "number";
  const bucket = numeric ? ((keyValue % SIZE) + SIZE) % SIZE : [...String(keyValue)].reduce((h, c) => h + c.charCodeAt(0), 0) % SIZE;
  const shown = numeric ? String(keyValue) : `'${keyValue}'`;
  return (
    <figure className="hash-frames" aria-label={`How ${shown} finds its bucket`}>
      <div className="hf-frame"><span className="hf-label">1. The key</span><span className="hf-key">{shown}</span></div>
      <span className="hf-arrow" aria-hidden="true">→</span>
      <div className="hf-frame"><span className="hf-label">2. Its bucket number</span><code>hash({shown}) % {SIZE} = {bucket}</code>{!numeric && <span className="hf-note">hash() gives some big number</span>}</div>
      <span className="hf-arrow" aria-hidden="true">→</span>
      <div className="hf-frame"><span className="hf-label">3. Straight to bucket {bucket}</span>
        <span className="hf-buckets">{Array.from({ length: SIZE }, (_, i) => <span key={i} className={i === bucket ? "on" : ""}>{i}</span>)}</span>
      </div>
    </figure>
  );
}

/** Big-O the way interviewers say it: "O(n²) time · O(1) extra space". */
export function costOf(c: { time: string; space: string; timeLabel?: string; spaceLabel?: string }): string {
  return `${c.timeLabel ?? `O(${c.time})`} time · ${c.spaceLabel ?? `O(${c.space})`} extra space`;
}

/** How the slow way grows: asked first, then shown as measured bars, with the reason and the Big-O. */
function Waste({ problem, onAnswered }: { problem: Problem; onAnswered: () => void }) {
  const growth = growthOf(problem);
  const slow = problem.approaches[0];
  const al = problem.lesson!.approaches[slow.id];
  const q = useMemo(() => complexityFor(problem, slow.id), [problem, slow.id]);
  const order = useMemo(() => (q ? shuffledIndices(q.choices.length, `${problem.slug}:grow`) : []), [q, problem.slug]);
  const [picked, setPicked] = useState<number | null>(q ? null : -1);
  const shown = useRef(Date.now());
  if (!growth) return null;
  const answered = picked !== null;
  const steps = growth.approaches[slow.id].steps;
  const max = Math.max(...steps);
  const right = q && picked !== null && picked >= 0 ? q.choices[picked].correct : undefined;
  const truth = q?.choices.find((c) => c.correct)?.label;
  const pick = (i: number) => {
    setPicked(i);
    onAnswered();
    record({ task: "complexity", problem: problem.slug, approach: slow.id, concepts: ["complexity"], correct: !!q!.choices[i].correct, ms: Date.now() - shown.current, detail: q!.detail });
  };
  if (!answered && q) {
    return (
      <div className="ss-aha">
        <p className="run-ask-q">{q.prompt}</p>
        <div className="ss-options">{order.map((i) => <button key={i} type="button" className="choice" onClick={() => pick(i)}>{q.choices[i].label}</button>)}</div>
      </div>
    );
  }
  return (
    <div className="ss-waste">
      {right !== undefined && (
        <p className={`ss-reply ${right ? "right" : "wrong"}`}>
          <strong>{right ? "Right." : "Not quite."}</strong> {truth} → <code>{al.complexity.timeLabel ?? `O(${al.complexity.time})`}</code> time. {al.complexity.timeWhy.replace(/\*\*/g, "")}
        </p>
      )}
      <figure className="ss-bars" aria-label="Steps the obvious way takes as the input grows">
        {growth.sizes.map((n, i) => (
          <div key={n} className="ss-bar-row">
            <span className="ss-bar-n">{n} items</span>
            <span className="ss-bar-track"><span className="ss-bar slow" style={{ width: `${Math.max(2, (steps[i] / max) * 100)}%` }} /></span>
            <span className="ss-bar-v">{steps[i].toLocaleString()}</span>
          </div>
        ))}
        <figcaption>Steps, measured by running it.</figcaption>
      </figure>
    </div>
  );
}

/** One question before the trick: the student finds it, sees it, then writes its key line. */
function Aha({ problem, onAnswered }: { problem: Problem; onAnswered: () => void }) {
  const lesson = problem.lesson!;
  const step = lesson.reasoning.at(-1)!;
  const order = useMemo(() => shuffledIndices(step.choices.length, `${problem.slug}:aha`), [problem.slug, step.choices.length]);
  const [picked, setPicked] = useState<number | null>(null);
  const recorded = useRef(false);
  const shown = useRef(Date.now());
  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    // A lesson without a key line to write is answered once the idea is chosen.
    if (!lesson.recall) onAnswered();
    const c = step.choices[i];
    if (!recorded.current) {
      recorded.current = true;
      const extra = c.misconception ? misconceptionById.get(c.misconception)?.concept : undefined;
      record({ task: "reason", problem: problem.slug, concepts: [...new Set([...step.concepts, ...(extra ? [extra] : [])])], correct: !!c.correct, misconception: c.misconception, detail: step.ask.replace(/[.?]$/, ""), ms: Date.now() - shown.current });
    }
  };
  const chosen = picked !== null ? step.choices[picked] : null;
  return (
    <div className="ss-aha">
      {chosen === null ? (
        <div className="ss-options">
          {order.map((i) => <button key={i} type="button" className="choice" onClick={() => pick(i)}>{step.choices[i].text}</button>)}
        </div>
      ) : (
        <>
          <p className={`ss-reply ${chosen.correct ? "right" : "wrong"}`}><strong>{chosen.correct ? "Yes." : "Not quite."}</strong> {chosen.reply.replace(/^(Yes|Right|Exactly|Not quite)[.!,:]?\s*/i, "")}</p>
          <div className="ss-trick" aria-label="The trick">
            <p className="ss-trick-label">The trick</p>
            <p className="ss-trick-text">{lesson.card.trick}</p>
          </div>
          {lesson.recall && <KeyLine problem={problem} onDone={onAnswered} />}
        </>
      )}
    </div>
  );
}

/** Recall, not recognition: write the trick's key line. Two tries, a hint, then the answer if needed. */
function KeyLine({ problem, onDone }: { problem: Problem; onDone: () => void }) {
  const rc = problem.lesson!.recall!;
  const [typed, setTyped] = useState("");
  const [misses, setMisses] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [result, setResult] = useState<"right" | "shown" | null>(null);
  const shown = useRef(Date.now());
  const finish = (how: "right" | "shown") => {
    setResult(how);
    onDone();
    record({ task: "reconstruct", problem: problem.slug, concepts: rc.concepts, correct: how === "right", hinted: how === "shown" || misses > 0, ms: Date.now() - shown.current, detail: `wrote the key line: ${rc.prefix} ${rc.answer}` });
  };
  const check = () => {
    const g = gradeRecall(rc, typed);
    if (g.ok) { saveWords(problem.slug, { keyLine: `${rc.prefix} ${typed.trim()}` }); finish("right"); return; }
    if (g.reason !== "wrong") { setFeedback(g.reason === "unknown" ? `${g.message}. Use the names in the code.` : "That isn’t a complete expression yet."); return; }
    setMisses((m) => m + 1);
    setFeedback(`Not yet. ${rc.hint}`);
  };
  if (result) {
    return (
      <div className={`ss-keyline done ${result}`} role="status">
        <p><code>{rc.prefix} {result === "right" ? typed.trim() : rc.answer}</code> {result === "right" ? "Right." : ""} {rc.why}</p>
      </div>
    );
  }
  return (
    <form className="ss-keyline" onSubmit={(e) => { e.preventDefault(); check(); }}>
      <label className="ss-keyline-ask" htmlFor="keyline">{rc.ask}</label>
      <div className="ss-keyline-row">
        <code className="ss-keyline-prefix">{rc.prefix}</code>
        <input id="keyline" className="ss-keyline-input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} aria-describedby={feedback ? "keyline-fb" : undefined} />
        <button type="submit" className="btn-filled">Check</button>
      </div>
      {feedback && <p id="keyline-fb" className="ss-keyline-fb">{feedback}{misses >= 2 && <> <button type="button" className="link" onClick={() => finish("shown")}>Show the answer</button></>}</p>}
    </form>
  );
}

/** Two bars at a large size, measured; then the two approaches race on an input the student picks. */
function Compare({ problem }: { problem: Problem }) {
  const growth = growthOf(problem);
  const lesson = problem.lesson!;
  if (!growth) return null;
  const n = growth.sizes.at(-1)!;
  const rows = problem.approaches.map((a) => ({ a, steps: growth.approaches[a.id].steps.at(-1)!, c: lesson.approaches[a.id].complexity }));
  const max = Math.max(...rows.map((r) => r.steps));
  return (
    <div className="ss-compare-wrap">
    <figure className="ss-bars ss-compare" aria-label={`Steps at ${n} items`}>
      {rows.map((r, i) => (
        <div key={r.a.id} className="ss-bar-row big">
          <span className="ss-bar-n">{r.a.name}<small>O({r.c.timeLabel ?? r.c.time})</small></span>
          <span className="ss-bar-track"><span className={`ss-bar ${i === 0 ? "slow" : "fast"}`} style={{ width: `${Math.max(2, (r.steps / max) * 100)}%` }} /></span>
          <span className="ss-bar-v">{r.steps.toLocaleString()}</span>
        </div>
      ))}
      <figcaption>Steps at {n} items, each a real run.</figcaption>
    </figure>
    <Race problem={problem} />
    </div>
  );
}

const run: Runner = (request) => traceLive(request);

/** Write it yourself, on the slide: run it against the reference, then check how it grows. */
function Try({ problem, onAnswered }: { problem: Problem; onAnswered: () => void }) {
  const checkable = useMemo(() => checkableOf(problem), [problem]);
  const fast = problem.approaches.at(-1)!;
  const key = `pillow.code.${problem.slug}`;
  const [code, setCode] = useState(() => { try { return localStorage.getItem(key) ?? starter(checkable); } catch { return starter(checkable); } });
  const [verdict, setVerdict] = useState<{ text: string; good?: boolean; why?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [peeked, setPeeked] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const recorded = useRef(false);
  useEffect(() => { try { localStorage.setItem(key, code); } catch { /* drafts are a convenience */ } }, [code, key]);

  const check = async () => {
    setBusy(true);
    setVerdict({ text: pythonReady() ? "Checking…" : "Starting Python in your browser…" });
    try {
      const reference = sourceOf(fast);
      const results = await checkSolution(checkable, code, reference, run, await buildCases(checkable, run));
      const failing = results.filter((r) => !r.pass);
      if (failing.length) {
        const f = failing[0];
        const why = f.error ? null : diagnose(problem.lesson!.diagnoses, checkable.params, f.args, f.got, f.expected);
        setVerdict({ text: f.error ? `${f.error.line ? `Line ${f.error.line}: ` : ""}${f.error.type}: ${f.error.message}` : `${results.length - failing.length} of ${results.length} pass. On ${f.label}, expected ${JSON.stringify(f.expected)}, got ${JSON.stringify(f.got)}.`, good: false, why: why ?? undefined });
      } else {
        onAnswered(); // every case passes: the slide is done, fast or not
        const growth = await measureGrowth(checkable, code, run);
        const efficient = !!growth && asGoodAs(growth.cls, growth.target);
        setVerdict(efficient
          ? { text: `All ${results.length} cases pass, and it grows like O(${growth!.cls}). That’s the fast way.`, good: true }
          : { text: `All ${results.length} cases pass, but it grows like O(${growth?.cls ?? "?"}). The fast way is O(${growth?.target ?? "?"}).`, good: false });
        if (!recorded.current) {
          recorded.current = true;
          record({ task: "implement", problem: problem.slug, approach: fast.id, concepts: problem.lesson!.approaches[fast.id].concepts as ConceptId[], correct: efficient, hinted: peeked, detail: efficient ? `wrote a working O(${growth!.cls}) solution` : `wrote a working solution that grows like O(${growth?.cls ?? "?"})` });
        }
      }
    } catch (e) {
      setVerdict({ text: (e as Error).message, good: false });
    }
    setBusy(false);
  };

  if (ordering) {
    return (
      <div className="ss-try">
        <Parsons source={sourceOf(fast)} seed={problem.slug} onSolved={() => {
          onAnswered();
          record({ task: "reconstruct", problem: problem.slug, approach: fast.id, concepts: problem.lesson!.approaches[fast.id].concepts as ConceptId[], correct: true, detail: "put the solution’s lines in order" });
        }} />
        <button type="button" className="link ss-switch" onClick={() => setOrdering(false)}>Write it instead</button>
      </div>
    );
  }
  return (
    <div className="ss-try">
      <div className="ss-editor"><Editor value={code} onChange={setCode} onRun={check} /></div>
      <div className="ss-try-row">
        <button type="button" className="btn-filled" onClick={check} disabled={busy}>{busy ? "Running…" : "Run"}</button>
        <button type="button" className="link" onClick={() => {
          setOrdering(true);
          // Skipping the writing is recorded, ungraded: it isn't a wrong answer, but it isn't code either.
          record({ task: "implement", problem: problem.slug, approach: fast.id, concepts: problem.lesson!.approaches[fast.id].concepts as ConceptId[], detail: "chose to order the lines instead of writing them" });
        }}>Not ready to write it? Put the lines in order</button>
        <button type="button" className="link" onClick={() => { setPeeked(true); setCode(sourceOf(fast)); }}>Show a solution</button>
      </div>
      {verdict?.why && <p className="ss-diagnosis" role="status"><strong>Likely bug:</strong> {verdict.why}</p>}
      {verdict && <p className={`ss-verdict ${verdict.good === true ? "right" : verdict.good === false ? "wrong" : ""}`} role="status">{verdict.text}</p>}
    </div>
  );
}

/** What to keep: how to recognise it, and where to practise next. */
function Keep({ problem, onOpen }: { problem: Problem; onOpen?: (slug: string) => void }) {
  const lesson = problem.lesson!;
  const [related, setRelated] = useState<{ slug: string; title: string; url: string; built: boolean }[]>([]);
  useEffect(() => {
    let live = true;
    import("../curriculum/curriculum").then((m) => {
      if (live) setRelated(m.relatedProblems(problem.slug, 3).map((p) => ({ slug: p.slug, title: p.title, url: p.url, built: p.lesson === "built" })));
    });
    return () => { live = false; };
  }, [problem.slug]);
  return (
    <div className="ss-keep">
      <p className="ss-spot"><span>Spot it when</span> {lesson.card.recognize}</p>
      <p className="ss-learned"><span>You just learned</span> {taughtBy(problem).filter((c) => !["arrays", "loops"].includes(c)).map(displayName).join(" · ")}</p>
      {related.length > 0 && (
        <p className="ss-next">
          <span>Practise next</span>
          {related.map((r) => r.built && onOpen
            ? <button key={r.slug} type="button" className="ss-chip" onClick={() => onOpen(r.slug)}>{r.title}</button>
            : <a key={r.slug} className="ss-chip" href={r.url} target="_blank" rel="noreferrer">{r.title} ↗</a>)}
        </p>
      )}
      <p className="ss-saved">Saved to your notes. It’ll come back for review.</p>
    </div>
  );
}
