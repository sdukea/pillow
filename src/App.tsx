import { lazy, Suspense, useEffect, useState } from "react";
import { PROBLEMS, type Problem } from "./content/problems";
import { Home } from "./home/Home";
import { loadRemote } from "./lib/remote";
import { isProblemDataLoaded, loadProblemData } from "./lib/data";
import { href, useRoute } from "./lib/router";

// Home loads with the app; every other screen loads when it's first opened.
const Slideshow = lazy(() => import("./slides/Slideshow").then((m) => ({ default: m.Slideshow })));
const KnowledgeMap = lazy(() => import("./map/KnowledgeMap").then((m) => ({ default: m.KnowledgeMap })));
const Explain = lazy(() => import("./explain/Explain").then((m) => ({ default: m.Explain })));

// The roadmap carries the 205-problem curriculum: load it only when it's opened.
const Roadmap = lazy(() => import("./roadmap/Roadmap").then((m) => ({ default: m.Roadmap })));
const Interview = lazy(() => import("./interview/Interview").then((m) => ({ default: m.Interview })));
const Planned = lazy(() => import("./planned/Planned").then((m) => ({ default: m.Planned })));
const Stats = lazy(() => import("./stats/Stats").then((m) => ({ default: m.Stats })));
const PillowPage = lazy(() => import("./home/PillowPage").then((m) => ({ default: m.PillowPage })));
const LeetCode = lazy(() => import("./leetcode/LeetCode").then((m) => ({ default: m.LeetCode })));
const Recap = lazy(() => import("./shelf/Recap").then((m) => ({ default: m.Recap })));
const Today = lazy(() => import("./today/Today").then((m) => ({ default: m.Today })));
// Development only: compiled out of production builds.
const Lab = import.meta.env.DEV ? lazy(() => import("./lab/Lab").then((m) => ({ default: m.Lab }))) : null;
const Placement = lazy(() => import("./diagnostic/Placement").then((m) => ({ default: m.Placement })));

// Routes:
//   /                      a calm welcome: one sentence, the one next step, and search
//   /pillow                Your Pillow: Today, your shelf, your path
//   /p/<slug>              the problem as a slideshow: one screen, one aha per slide
//   /p/<slug>/recap        a 60-second recap from the shelf: the trick, a key frame, your words
//   /p/<slug>/play, /lesson  old addresses: they open the slideshow
//   /explain?q=…           a problem that isn't in the library yet
//   /map                   your knowledge map, from the evidence of what you've answered
//   /roadmap               the 16-week plan, and where you are in it
//   /placement             a few questions to find your starting week
//   /leetcode              bring your LeetCode: what you've solved, one question, then a plan
//   /stats                 hidden: understanding rate, drop-off and guess rate, from this browser
//   /today                 today's session: weak concepts, FSRS reviews, Which trick? (/review, /drill redirect)
//   /interview             a mock interview on an unseen problem, and past reports
export function App() {
  return (
    <Suspense fallback={<main className="home" aria-busy="true" />}>
      <Screens />
    </Suspense>
  );
}

function Screens() {
  const [route, go] = useRoute();
  const m = route.path.match(/^\/p\/([\w-]+)(\/lesson|\/play|\/recap)?\/?$/);
  const home = () => go("/");

  if (route.path === "/explain") {
    return <Explain query={route.search.get("q") ?? ""} onOpen={(slug) => go(`/p/${slug}`, { replace: true })} onHome={home} />;
  }
  if (m) {
    // The playground and the full lesson were folded into the slideshow; old links still land.
    if (m[2] === "/recap") {
      const p = PROBLEMS.find((x) => x.slug === m[1]);
      if (p?.lesson) return <WithData key={p.slug} problem={p}><Recap problem={p} onLesson={() => go(`/p/${p.slug}`)} onHome={() => go("/pillow")} /></WithData>;
    }
    if (m[2]) return <Redirect to={`/p/${m[1]}`} go={go} />;
    const show = (problem: Problem) => <Slideshow key={problem.slug} problem={problem} warm={route.search.has("warm")} onHome={home} onOpen={(slug) => go(`/p/${slug}`)} />;
    const builtIn = PROBLEMS.find((p) => p.slug === m[1]);
    if (builtIn) return <WithData key={builtIn.slug} problem={builtIn}>{show(builtIn)}</WithData>;
    // A roadmap problem without a lesson gets its own page; anything else may be explained by the server.
    return <Planned key={m[1]} slug={m[1]} onNext={() => startNext(go)} onOpen={(slug) => go(`/p/${slug}`)} onHome={home} notFound={() => <Remote key={m[1]} slug={m[1]} onHome={home} render={show} />} />;
  }
  if (route.path === "/map") {
    return <KnowledgeMap key={route.search.get("c") ?? ""} initial={route.search.get("c")} onOpen={(slug) => go(`/p/${slug}`)} onHome={() => (history.length > 1 ? history.back() : home())} />;
  }
  if (route.path === "/roadmap") {
    return (
      <Suspense fallback={<main className="roadmap" aria-busy="true" />}>
        <Roadmap onOpen={(slug) => go(`/p/${slug}`)} onConcept={(id) => go(`/map?c=${id}`)} onPlacement={() => go("/placement")} onHome={() => (history.length > 1 ? history.back() : home())} />
      </Suspense>
    );
  }
  if (Lab && route.path === "/lab") {
    return <Suspense fallback={<main className="lab" aria-busy="true" />}><Lab id={route.search.get("v")} /></Suspense>;
  }
  if (route.path === "/interview") {
    return <Suspense fallback={<main className="interview" aria-busy="true" />}><Interview onHome={home} onConcept={(id) => go(`/map?c=${id}`)} onOpen={(slug) => go(`/p/${slug}`)} /></Suspense>;
  }
  // Review and Which trick? were merged into Today (Brief 2); old links still land.
  if (route.path === "/review" || route.path === "/drill") return <Redirect to="/today" go={go} />;
  if (route.path === "/stats") {
    return <Stats onHome={home} />;
  }
  if (route.path === "/leetcode") {
    return <LeetCode onOpen={(slug) => go(`/p/${slug}`)} onHome={home} />;
  }
  if (route.path === "/pillow") {
    return <PillowPage onOpen={(slug) => go(`/p/${slug}`)} onGo={(path) => go(path)} onHome={home} />;
  }
  if (route.path === "/today") {
    return (
      <Suspense fallback={<main className="review" aria-busy="true" />}>
        <Today onOpen={(slug) => go(`/p/${slug}`)} onConcept={(id) => go(`/map?c=${id}`)} onHome={() => go("/pillow")} />
      </Suspense>
    );
  }
  if (route.path === "/placement") {
    return (
      <Suspense fallback={<main className="placement" aria-busy="true" />}>
        <Placement onRoadmap={() => startNext(go, { replace: true, lessonOnly: true })} onHome={home} />
      </Suspense>
    );
  }
  if (route.path !== "/") return <NotFound onHome={home} message="There’s nothing at this address." />;
  return <Home onOpen={(slug) => go(`/p/${slug}`)} onExplain={(q) => go(`/explain?q=${encodeURIComponent(q)}`)} onGo={(path) => go(path)} onStart={() => startNext(go)} />;
}

/**
 * Open the next problem on the student's path. With a LeetCode plan (ADR 0027) that's the plan's next
 * problem, or the plan itself once it's finished. Otherwise, or right after placement, it's the first
 * lesson from their week that isn't finished.
 */
async function startNext(go: (path: string, o?: { replace?: boolean }) => void, { replace = false, lessonOnly = false } = {}) {
  const [{ nextProblem }, { assess }, { allEvidence }, { finishedNow }, { leetcodeNow }, { buildPlan, nextInPlan }, { CURRICULUM }] = await Promise.all([
    import("./curriculum/roadmap"), import("./knowledge/model"), import("./knowledge/evidence"), import("./lib/notes"),
    import("./leetcode/store"), import("./leetcode/plan"), import("./curriculum/curriculum"),
  ]);
  const mine = leetcodeNow();
  if (mine?.goal && !lessonOnly) {
    const next = nextInPlan(buildPlan(mine.goal, new Set(mine.solved), new Set([...finishedNow(), ...mine.done]), CURRICULUM));
    go(next ? `/p/${next.slug}` : "/leetcode", { replace });
    return;
  }
  const log = allEvidence();
  go(`/p/${nextProblem(assess(log), log, finishedNow())?.slug ?? "two-sum"}`, { replace });
}

function Redirect({ to, go }: { to: string; go: (path: string, o?: { replace?: boolean }) => void }) {
  useEffect(() => { go(to, { replace: true }); }, [to, go]);
  return null;
}

/** Renders a problem's screens once its traces and growth have loaded (they're fetched per problem). */
function WithData({ problem, children }: { problem: Problem; children: React.ReactNode }) {
  const [ready, setReady] = useState(() => isProblemDataLoaded(problem));
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (ready) return;
    let live = true;
    loadProblemData(problem).then(() => { if (live) setReady(true); }, (e: Error) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [problem, ready]);
  if (error) return <NotFound onHome={() => history.back()} message={`This problem couldn’t load: ${error}`} />;
  return ready ? <>{children}</> : <main className="home" aria-busy="true" />;
}

/** A problem explained live, loaded from Pillow's server, then shown like any other. */
function Remote({ slug, onHome, render }: { slug: string; onHome: () => void; render: (p: Problem) => React.ReactNode }) {
  const [state, setState] = useState<{ problem?: Problem; error?: string }>({});
  useEffect(() => {
    loadRemote(slug).then((problem) => setState({ problem }), (e: Error) => setState({ error: e.message }));
  }, [slug]);
  if (state.problem) return <>{render(state.problem)}</>;
  return state.error ? <NotFound onHome={onHome} message={state.error} /> : <main className="home" aria-busy="true" />;
}

function NotFound({ onHome, message }: { onHome: () => void; message: string }) {
  return (
    <main className="home">
      <h1 className="wordmark">Not Found</h1>
      <p className="home-sub">{message} <a href={href("/")} onClick={(e) => { e.preventDefault(); onHome(); }}>Back to Pillow</a>.</p>
    </main>
  );
}
