// Re-measures every pinned act whenever the watched element's height
// changes. Needed because the dashboard mounts lazily and its real content
// (chart, 9-player grid, insight panel) is much taller than its loading
// placeholder — every act pinned below it would otherwise keep the pin
// start position baked in from before that layout settled, and scrolling
// through those acts would look stuck or skip.
import { useEffect } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export default function useScrollTriggerRefresh(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    let raf = 0;
    const scheduleRefresh = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    };

    const ro = new ResizeObserver(scheduleRefresh);
    ro.observe(el);

    // belt-and-suspenders: async image/font loads inside the watched
    // element can shift height without a ResizeObserver-visible resize of
    // the element itself firing in time, so also refresh a couple of times
    // as the page settles after mount
    const t1 = setTimeout(scheduleRefresh, 600);
    const t2 = setTimeout(scheduleRefresh, 1800);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [ref]);
}
