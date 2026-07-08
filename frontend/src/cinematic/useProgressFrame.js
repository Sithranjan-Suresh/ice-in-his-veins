// Runs a rAF loop while a cinema section is pinned, handing the latest scroll
// progress (0..1) to the draw callback. Acts write styles / paint canvases
// directly from this — no React re-renders on the scroll path.
import { useEffect, useRef } from "react";

export default function useProgressFrame(progressRef, active, fn) {
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    if (!active) return undefined;
    let raf = 0;
    let last = -1;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const p = progressRef.current || 0;
      if (p !== last) {
        fnRef.current(p);
        last = p;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, progressRef]);
}

// helpers for choreographing acts
export const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
