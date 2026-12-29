// Act V: the headline riser and faller side by side while their high-leverage
// deltas count up. Each card names its own tier, because the two shifts don't
// have to come from the same one.
import { useEffect, useRef, useState } from "react";
import CinemaSection from "../CinemaSection";
import useProgressFrame, { seg, easeOut } from "../useProgressFrame";
import Headshot from "../../components/Headshot";
import { loadHeadline, loadIndex } from "../../lib/data";

const signed = (v) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(2)}`;
const ciText = ({ epa_delta_ci: [lo, hi] }) => `95% CI ${signed(lo)} to ${signed(hi)}`;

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
        <p className="act-tier cold">L4 AND L5 · HIGH LEVERAGE</p>
        <h2 className="act-name">Ice vs. <em className="hot">heat</em></h2>
      </header>
      <div className="compare-duel">
        <div className="compare-side rises" ref={leftRef}>
          <Headshot player={duel.riser} className="compare-photo" />
          <h3>{duel.riser.player_name}</h3>
          <p className="compare-num mono good" ref={leftNumRef}>+0.00</p>
          <p className="compare-caption">EPA/play above his baseline<br />in leverage tier {duel.riser.bin_index}<br />{ciText(duel.riser)}</p>
        </div>
        <div className="compare-vs" ref={vsRef}>
          <span>VS</span>
        </div>
        <div className="compare-side falls" ref={rightRef}>
          <Headshot player={duel.faller} className="compare-photo" />
          <h3>{duel.faller.player_name}</h3>
          <p className="compare-num mono bad" ref={rightNumRef}>−0.00</p>
          <p className="compare-caption">EPA/play below his baseline<br />in leverage tier {duel.faller.bin_index}<br />{ciText(duel.faller)}</p>
        </div>
        <div className="compare-stream" ref={streamRef} aria-hidden="true" />
      </div>
      <p className="film-line">{duel.caveat}</p>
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
          caveat: headline.caveat,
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
