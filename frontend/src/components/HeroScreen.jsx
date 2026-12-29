import { useEffect, useRef, useState } from "react";
import "./HeroScreen.css";

// Animated leverage gauge: a semicircular dial whose needle points at the
// current leverage tier. Standalone (no `progress` prop), it sweeps once
// from garbage time to ice-cold on mount. Given a `progress` ref (0–1,
// written every frame by a scroll driver), the needle tracks it continuously
// instead. This is used by the cinematic hero so this and the broadcast-frame HUD
// never disagree about the current leverage reading.
const MIN_DEG = -88;
const MAX_DEG = 72;

export function LeverageGauge({ progressRef }) {
  const [swept, setSwept] = useState(false);
  const needleRef = useRef(null);

  useEffect(() => {
    if (progressRef) return undefined; // driven externally instead
    const t = setTimeout(() => setSwept(true), 300);
    return () => clearTimeout(t);
  }, [progressRef]);

  useEffect(() => {
    if (!progressRef) return undefined;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const p = progressRef.current || 0;
      const deg = MIN_DEG + (MAX_DEG - MIN_DEG) * p;
      if (needleRef.current) needleRef.current.style.transform = `rotate(${deg}deg)`;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [progressRef]);

  const ticks = Array.from({ length: 11 }, (_, i) => {
    const angle = (-180 + i * 18) * (Math.PI / 180);
    const x1 = 150 + 118 * Math.cos(angle);
    const y1 = 140 + 118 * Math.sin(angle);
    const x2 = 150 + 128 * Math.cos(angle);
    const y2 = 140 + 128 * Math.sin(angle);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1d3050" strokeWidth="2" />;
  });

  return (
    <svg viewBox="0 0 300 160" className="gauge" role="img" aria-label="Leverage gauge">
      <defs>
        <linearGradient id="gaugeArc" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1d3050" />
          <stop offset="60%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#67e8f9" />
        </linearGradient>
      </defs>
      <path
        d="M 30 140 A 120 120 0 0 1 270 140"
        fill="none"
        stroke="url(#gaugeArc)"
        strokeWidth="10"
        strokeLinecap="round"
      />
      {ticks}
      <g
        ref={needleRef}
        className={`needle ${progressRef ? "driven" : swept ? "swept" : ""}`}
      >
        <line x1="150" y1="140" x2="150" y2="34" stroke="#e6f1ff" strokeWidth="3" strokeLinecap="round" />
        <circle cx="150" cy="140" r="7" fill="#67e8f9" />
      </g>
      <text x="30" y="158" fill="#5a7396" fontSize="11">garbage time</text>
      <text x="270" y="158" fill="#67e8f9" fontSize="11" textAnchor="end">ice cold</text>
    </svg>
  );
}
