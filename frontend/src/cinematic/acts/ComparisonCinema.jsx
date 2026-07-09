// Act V — TWO FINGERPRINTS, ONE MOMENT. The headline riser and faller face
// off as holographic silhouettes while their real high-leverage deltas count
// up. A particle stream crosses between them. The interactive comparison
// lives in the dashboard above; this act is its cinematic argument.
import { useEffect, useRef, useState } from "react";
import CinemaSection from "../CinemaSection";
import useProgressFrame, { seg, easeOut } from "../useProgressFrame";
import { loadHeadline, loadIndex } from "../../lib/data";

function Stage({ progressRef, active, duel }) {
  const headRef = useRef(null);
  const leftRef = useRef(null);
  const rightRef = useRef(null);
  const leftNumRef = useRef(null);
  const rightNumRef = useRef(null);
  const vsRef = useRef(null);
  const streamRef = useRef(null);

  useProgressFrame(progressRef, active, (p) => {
    if (headRef.current) {
      const t = easeOut(seg(p, 0.02, 0.2));
      headRef.current.style.opacity = t;
      headRef.current.style.transform = `translateY(${(1 - t) * 24}px)`;
    }
    const enter = easeOut(seg(p, 0.02, 0.3));
    if (leftRef.current) {
      leftRef.current.style.opacity = enter;
      leftRef.current.style.transform = `translateX(${(1 - enter) * -60}px)`;
    }
    if (rightRef.current) {
      rightRef.current.style.opacity = enter;
      rightRef.current.style.transform = `translateX(${(1 - enter) * 60}px)`;
    }
    if (vsRef.current) {
      const t = easeOut(seg(p, 0.25, 0.45));
      vsRef.current.style.opacity = t;
      vsRef.current.style.transform = `scale(${0.6 + 0.4 * t})`;
    }
    // finish counting soon after the cards settle (0.3) — leaving the payoff
    // number stuck at 0.00 for most of the section reads as broken, not epic
    const count = easeOut(seg(p, 0.22, 0.5));
    if (duel && leftNumRef.current) {
      leftNumRef.current.textContent =
        `+${(duel.riser.epa_delta * count).toFixed(2)}`;
    }
    if (duel && rightNumRef.current) {
      rightNumRef.current.textContent =
        `−${Math.abs(duel.faller.epa_delta * count).toFixed(2)}`;
    }
    if (streamRef.current) {
      streamRef.current.style.opacity = seg(p, 0.3, 0.5);
      streamRef.current.style.backgroundPositionX = `${p * 600}px`;
    }
  });

  if (!duel) return <div className="compare-stage" />;

  return (
    <div className="compare-stage">
      <header className="act-head" ref={headRef}>
        <p className="act-tier cold">L5 · ICE COLD</p>
        <h2 className="act-name">Ice vs. <em className="hot">heat</em></h2>
      </header>
      <div className="compare-duel">
        <div className="compare-side rises" ref={leftRef}>
          {duel.riser.headshot_url && <img src={duel.riser.headshot_url} alt="" />}
          <h3>{duel.riser.player_name}</h3>
          <p className="compare-num mono good" ref={leftNumRef}>+0.00</p>
          <p className="compare-caption">EPA/play above his baseline<br />when it's coldest</p>
        </div>
        <div className="compare-vs" ref={vsRef}>
          <span>VS</span>
        </div>
        <div className="compare-side falls" ref={rightRef}>
          {duel.faller.headshot_url && <img src={duel.faller.headshot_url} alt="" />}
          <h3>{duel.faller.player_name}</h3>
          <p className="compare-num mono bad" ref={rightNumRef}>−0.00</p>
          <p className="compare-caption">EPA/play below his baseline<br />when it's coldest</p>
        </div>
        <div className="compare-stream" ref={streamRef} aria-hidden="true" />
      </div>
      <p className="film-line">Same league. Same moments. Opposite fingerprints.</p>
    </div>
  );
}

export default function ComparisonCinema({ asset }) {
  const [duel, setDuel] = useState(null);

  useEffect(() => {
    Promise.all([loadHeadline(), loadIndex()])
      .then(([headline, index]) => {
        const byId = Object.fromEntries(index.map((p) => [p.player_id, p]));
        setDuel({
          riser: { ...headline.riser, ...byId[headline.riser.player_id] },
          faller: { ...headline.faller, ...byId[headline.faller.player_id] },
        });
      })
      .catch(() => {});
  }, []);

  return (
    <CinemaSection id="comparison" asset={asset} length={1.7} className="act-compare">
      {({ progressRef, active }) => (
        <Stage progressRef={progressRef} active={active} duel={duel} />
      )}
    </CinemaSection>
  );
}
