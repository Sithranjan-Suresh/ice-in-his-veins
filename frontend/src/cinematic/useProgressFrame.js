// Runs a rAF loop while a cinema section is on screen, handing the latest scroll
// progress (0..1) to the draw callback. Acts write styles / paint canvases
// directly from this, with no React re-renders on the scroll path.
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

  // Also draw once after every render, so data that arrives while the page is
  // still shows up, and an act scrolled past quickly settles on its last frame.
  useEffect(() => {
    fnRef.current(progressRef.current || 0);
  });

  // resizing a canvas clears it, so redraw after the act has resized its own
  useEffect(() => {
    const redraw = () => fnRef.current(progressRef.current || 0);
    window.addEventListener("resize", redraw);
    return () => window.removeEventListener("resize", redraw);
  }, [progressRef]);
}

// helpers for choreographing acts
export const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
