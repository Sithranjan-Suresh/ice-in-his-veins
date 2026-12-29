// Lenis smooth scrolling. Off under prefers-reduced-motion, where the page
// uses native scroll.
import { useEffect, useRef } from "react";
import Lenis from "lenis";

export default function useSmoothScroll() {
  const lenisRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true, autoRaf: true });
    lenisRef.current = lenis;
    window.__lenis = lenis; // programmatic scroll handle (demo recording, browser checks)

    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  return lenisRef;
}
