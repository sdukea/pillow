import { useEffect, useMemo } from "react";
import { PROBLEMS } from "../content/problems";
import { allEvidence } from "../knowledge/evidence";
import { conceptsOf } from "../map/KnowledgeMap";
import { buildSlides } from "../slides/slides";
import { loadActivity } from "./activity";
import { dropOff, guessRate, understandingRate } from "./metrics";

// A hidden page (not linked anywhere) with the brief's three measures, from this browser's data.

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function Stats({ onHome }: { onHome: () => void }) {
  useEffect(() => { document.title = "Stats · Pillow"; }, []);
  const log = useMemo(allEvidence, []);
  const views = useMemo(loadActivity, []);
  const guess = guessRate(log);
  const drop = dropOff(views);
  const slideNames = PROBLEMS.find((p) => p.lesson) ? buildSlides(PROBLEMS.find((p) => p.lesson)!).map((s) => s.kind) : [];
  const rows = PROBLEMS.filter((p) => p.lesson).map((p) => ({ p, u: understandingRate(log, p.slug, conceptsOf(p)) }));
  return (
    <main className="review stats">
      <header className="map-top">
        <button type="button" className="glass-circle" onClick={onHome} aria-label="Back to Your Pillow">
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5" /></svg>
        </button>
        <div><h1>Stats</h1><p className="map-sub">From this browser only. Nothing is sent anywhere.</p></div>
      </header>

      <section className="stats-card" aria-labelledby="u-title">
        <h2 id="u-title">Understanding rate</h2>
        <p className="muted">Concepts answered right, without hints, 8+ hours later or in another problem.</p>
        <table className="stats-table">
          <thead><tr><th scope="col">Problem</th><th scope="col">Understood</th><th scope="col">Rate</th></tr></thead>
          <tbody>
            {rows.map(({ p, u }) => (
              <tr key={p.slug}><th scope="row">{p.title}</th><td>{u ? `${u.understood} of ${u.of}` : "Not opened"}</td><td>{u ? pct(u.rate) : "—"}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="stats-card" aria-labelledby="d-title">
        <h2 id="d-title">Drop-off</h2>
        <p className="muted">{drop.visits ? `${drop.finished} of ${drop.visits} visits reached the last slide.` : "No visits yet."}</p>
        {drop.visits > 0 && (
          <table className="stats-table">
            <thead><tr><th scope="col">Left on</th><th scope="col">Visits</th></tr></thead>
            <tbody>{slideNames.map((k) => <tr key={k}><th scope="row">{k}</th><td>{drop.left[k] ?? 0}</td></tr>)}</tbody>
          </table>
        )}
      </section>

      <section className="stats-card" aria-labelledby="g-title">
        <h2 id="g-title">Guess rate</h2>
        <p className="muted">Right answers given within 2 seconds of the question appearing.</p>
        <p className="stats-big">{guess.of ? `${pct(guess.rate)} (${guess.fast} of ${guess.of})` : "No timed answers yet."}</p>
      </section>
    </main>
  );
}
