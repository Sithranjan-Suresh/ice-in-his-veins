// Act VII: the headline finding again, then the closing line.
import { useEffect, useRef, useState } from "react";
import { loadHeadline } from "../../lib/data";

export default function Finale({ onExplore }) {
  const [headline, setHeadline] = useState(null);
  const [seen, setSeen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    loadHeadline().then(setHeadline).catch(() => {});
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        io.disconnect();
      },
      { threshold: 0.3 }
    );
    io.observe(rootRef.current);
    return () => io.disconnect();
  }, []);

  const reveal = `film-reveal${seen ? " is-in" : ""}`;

  return (
    <section className="finale" ref={rootRef} id="finale">
      <p className={`film-kicker ${reveal}`}>the closing argument</p>
      {headline && <p className={`finale-headline ${reveal}`}>{headline.sentence} {headline.caveat}</p>}
      <h2 className={`finale-thesis ${reveal}`}>
        PRESSURE,<br />
        <span className="film-title-veins">MEASURED.</span>
      </h2>
      <button className={`film-cta ${reveal}`} onClick={onExplore}>
        Explore the fingerprints ↑
      </button>
      <footer className={`finale-footer ${reveal}`}>
        <span>ICE IN HIS VEINS</span>
        <span>nflverse play-by-play · 2023–2025 · every formula is in the repo</span>
      </footer>
    </section>
  );
}
