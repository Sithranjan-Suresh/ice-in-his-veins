// One-shot re-measure after the lazily-loaded dashboard's real content
// settles in. Every pinned act below it (comparison, methodology, finale)
// computes its ScrollTrigger position from the DOM layout at mount time; if
// the dashboard's real height (chart + 9-player grid + insight panel) lands
// after that, everything below is off until something calls refresh().
//
// This used to run on every ResizeObserver tick, which was a real bug: a
// refresh while the user is already scrolled into a pinned section below
// resets that section's progress, which looked exactly like "a gap of dead
// space, then the section's title plays again from the start." Firing once,
// and skipping entirely if the user has already scrolled past the watched
// element, avoids that.
import { useEffect } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export default function useScrollTriggerRefresh(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    let done = false;
    const refreshOnce = () => {
      if (done) return;
      // if the user has already scrolled past this element, a refresh could
      // reset progress in whatever pinned section they're currently inside
      const stillAbove = el.getBoundingClientRect().bottom > 0 && window.scrollY < el.offsetTop + el.offsetHeight;
      if (!stillAbove) return;
      done = true;
      ScrollTrigger.refresh();
    };

    // the dashboard's content settles in a few waves (chunk load, then
    // player index fetch, then chart render) — one refresh after it's had
    // time to reach its real height is enough; skip if the user has moved on
    const t = setTimeout(refreshOnce, 1200);
    return () => clearTimeout(t);
  }, [ref]);
}
