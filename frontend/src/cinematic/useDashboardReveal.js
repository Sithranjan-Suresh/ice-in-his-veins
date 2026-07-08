// Scroll-reveal for the existing dashboard without touching its components:
// direct children of .dashboard get the .film-reveal class and slide in as
// they enter the viewport. A MutationObserver catches the async-rendered
// pieces (selector, chart) as they mount.
import { useEffect } from "react";

export default function useDashboardReveal(rootRef, ready = true) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !ready) return undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12 }
    );

    const arm = () => {
      const dash = root.querySelector(".dashboard");
      if (!dash) return;
      for (const child of dash.children) {
        if (child.classList.contains("film-reveal")) continue;
        child.classList.add("film-reveal");
        if (reduced) child.classList.add("is-in");
        else io.observe(child);
      }
    };

    arm();
    const mo = new MutationObserver(arm);
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      io.disconnect();
    };
  }, [rootRef, ready]);
}
