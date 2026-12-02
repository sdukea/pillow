import { lazy, Suspense, useEffect } from "react";

// Your Pillow as its own page (ADR 0023, 0024): Today, the shelf and the path, one quiet link from
// home. The sections need the curriculum, so they load with the page.

const YourPillow = lazy(() => import("./YourPillow"));

interface Props { onOpen: (slug: string) => void; onGo: (path: string) => void; onHome: () => void }

export function PillowPage({ onOpen, onGo, onHome }: Props) {
  useEffect(() => { document.title = "Your Pillow · Pillow"; }, []);
  return (
    <main className="home your-pillow">
      <header className="map-top">
        <button type="button" className="glass-circle" onClick={onHome} aria-label="Back to Pillow">
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5" /></svg>
        </button>
        <div><h1>Your Pillow</h1></div>
      </header>
      <Suspense fallback={<div className="yp-loading" aria-busy="true" />}>
        <YourPillow onOpen={onOpen} onToday={() => onGo("/today")} onRecap={(slug) => onGo(`/p/${slug}/recap`)} onGo={onGo} />
      </Suspense>
    </main>
  );
}
