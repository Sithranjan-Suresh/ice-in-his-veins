// Act VII — the closing impression. The headline stat returns, huge and
// unhurried, then the thesis line the whole film argues for.
import { useEffect, useRef, useState } from "react";
import { loadHeadline } from "../../lib/data";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function Finale({ onExplore }) {
  const [headline, setHeadline] = useState(null);
  const rootRef = useRef(null);

  useEffect(() => {
    loadHeadline().then(setHeadline).catch(() => {});
  }, []);

  useEffect(() => {
    if (!headline) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(".finale-reveal", {
        opacity: 0,
        y: 42,
        duration: 1.1,
        ease: "power3.out",
        stagger: 0.18,
        scrollTrigger: { trigger: rootRef.current, start: "top 65%" },
      });
    }, rootRef);
    return () => ctx.revert();
  }, [headline]);

  return (
    <section className="finale" ref={rootRef} id="finale">
      <p className="film-kicker finale-reveal">the closing argument</p>
      {headline && <p className="finale-headline finale-reveal">{headline.sentence}</p>}
      <h2 className="finale-thesis finale-reveal">
        PRESSURE ISN'T A NARRATIVE.<br />
        <span className="film-title-veins">IT'S MEASURABLE.</span>
      </h2>
      <button className="film-cta finale-reveal" onClick={onExplore}>
        Explore the fingerprints ↑
      </button>
      <footer className="finale-footer finale-reveal">
        <span>ICE IN HIS VEINS</span>
        <span>nflverse play-by-play · 2023–2025 · every number traceable to a stated formula</span>
      </footer>
    </section>
  );
}
