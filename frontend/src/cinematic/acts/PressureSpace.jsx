// Act III — PRESSURE, SUSPENDED. Football data as physical objects: glass
// panels carrying the real league numbers orbit slowly through depth while
// faint field markings scroll beneath. Panels are DOM so the numbers are
// always real, crisp, and accessible.
import { useEffect, useRef, useState } from "react";
import CinemaSection from "../CinemaSection";
import useProgressFrame, { seg, easeOut } from "../useProgressFrame";
import { loadLeague } from "../../lib/data";

function Stage({ progressRef, active, league }) {
  const panelRefs = useRef([]);
  const fieldRef = useRef(null);
  const titleRef = useRef(null);

  useProgressFrame(progressRef, active, (p) => {
    const narrow = window.innerWidth <= 720; // phones orbit vertically instead
    const enter = easeOut(seg(p, 0, 0.35));
    panelRefs.current.forEach((el, i) => {
      if (!el) return;
      const phase = p * Math.PI * 2 * 0.5 + (i * Math.PI * 2) / 6;
      const x = Math.sin(phase) * (narrow ? 8 : 28); // vw offset
      const z = Math.cos(phase);                   // -1 (far) .. 1 (near)
      const y = narrow ? Math.sin(phase) * 22 : Math.sin(phase * 1.7 + i) * 6;
      el.style.opacity = enter * (0.45 + 0.55 * (z + 1) / 2);
      el.style.transform =
        `translate(-50%, -50%) translate3d(${x}vw, ${y}vh, 0) ` +
        `scale(${0.72 + 0.3 * (z + 1) / 2}) rotateY(${-x * 0.7}deg)`;
      el.style.zIndex = String(Math.round(10 + z * 9));
      el.style.filter = `blur(${Math.max(0, -z) * 2.2}px)`;
    });
    if (fieldRef.current) {
      fieldRef.current.style.transform = `translateY(${-p * 220}px)`;
      fieldRef.current.style.opacity = enter * 0.5;
    }
    if (titleRef.current) {
      const t = easeOut(seg(p, 0.04, 0.25));
      titleRef.current.style.opacity = t;
      titleRef.current.style.transform = `translateY(${(1 - t) * 24}px)`;
    }
  });

  const bins = league?.bins || [];

  const panels = [
    {
      key: "epa",
      title: "EPA / play by tier",
      body: (
        <div className="glass-bars">
          {bins.map((b) => (
            <div key={b.bin_index} className="glass-bar">
              <div
                className="glass-bar-fill"
                style={{ height: `${Math.max(6, 50 + b.epa_per_play * 400)}%` }}
              />
              <span>{b.bin_index}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      key: "n",
      title: "Qualifying dropbacks",
      body: (
        <p className="glass-big mono">
          {league ? league.n_qualifying_dropbacks.toLocaleString() : "—"}
        </p>
      ),
    },
    {
      key: "formula",
      title: "Leverage",
      body: (
        <p className="glass-formula mono">
          10 × (close · tight · urgent · critical)<sup>¼</sup>
        </p>
      ),
    },
    {
      key: "wp",
      title: "Win probability",
      body: (
        <svg viewBox="0 0 120 48" className="glass-spark" aria-hidden="true">
          <path
            d="M0 40 C 20 38, 30 30, 45 26 S 70 30, 82 18 S 105 6, 120 8"
            fill="none" stroke="currentColor" strokeWidth="2"
          />
        </svg>
      ),
    },
    {
      key: "cpoe",
      title: "CPOE by tier",
      body: (
        <p className="glass-rows mono">
          {bins.map((b) => (
            <span key={b.bin_index}>
              T{b.bin_index}{" "}
              <em className={b.cpoe < 0 ? "neg" : ""}>
                {b.cpoe > 0 ? "+" : ""}{b.cpoe.toFixed(2)}
              </em>
            </span>
          ))}
        </p>
      ),
    },
    {
      key: "tiers",
      title: "Five tiers of cold",
      body: <p className="glass-tiers">garbage&nbsp;time&nbsp;→&nbsp;ice&nbsp;cold</p>,
    },
  ];

  return (
    <div className="pressure-stage">
      <div className="pressure-field" ref={fieldRef} aria-hidden="true" />
      <header className="act-head" ref={titleRef}>
        <p className="act-tier">L3 · MEDIUM LEVERAGE</p>
        <h2 className="act-name">Data, <em>suspended</em></h2>
      </header>
      {panels.map((panel, i) => (
        <div
          key={panel.key}
          className="glass-panel pressure-panel"
          ref={(el) => { panelRefs.current[i] = el; }}
        >
          <h3>{panel.title}</h3>
          {panel.body}
        </div>
      ))}
    </div>
  );
}

export default function PressureSpace({ asset }) {
  const [league, setLeague] = useState(null);
  useEffect(() => {
    loadLeague().then(setLeague).catch(() => {});
  }, []);

  return (
    <CinemaSection id="pressure" asset={asset} length={1.9} className="act-pressure">
      {({ progressRef, active }) => (
        <Stage progressRef={progressRef} active={active} league={league} />
      )}
    </CinemaSection>
  );
}
