import { type ReactNode, useLayoutEffect, useRef, useState } from "react";

/**
 * Shows its content at full size when it fits, and scales it down when it doesn't, so a slide never
 * scrolls (ADR 0020). Never scales up: small things stay crisp.
 */
export function FitBox({ children, className = "" }: { children: ReactNode; className?: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const o = outer.current, i = inner.current;
    if (!o || !i) return;
    const fit = () => {
      const w = i.scrollWidth, h = i.scrollHeight;
      if (!w || !h) return;
      // The space inside the box's padding is what the content actually has.
      const cs = getComputedStyle(o);
      const availW = o.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const availH = o.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      setScale(Math.min(1, availW / w, availH / h));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={outer} className={`fitbox ${className}`}>
      <div ref={inner} className="fitbox-inner" style={{ transform: `scale(${scale})` }}>{children}</div>
    </div>
  );
}
