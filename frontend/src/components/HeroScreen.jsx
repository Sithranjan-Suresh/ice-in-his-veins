import { useEffect, useState } from "react";
import { loadHeadline, loadIndex } from "../lib/data";
import "./HeroScreen.css";

const FLAGSHIP_ID = "00-0039918"; // Caleb Williams

// Animated leverage gauge: a semicircular dial whose needle sweeps from
// garbage time to ice-cold as the hero loads. Exported — the cinematic hero
// reuses it.
export function LeverageGauge() {
  const [swept, setSwept] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSwept(true), 300);
    return () => clearTimeout(t);
  }, []);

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
      <g className={`needle ${swept ? "swept" : ""}`}>
        <line x1="150" y1="140" x2="150" y2="34" stroke="#e6f1ff" strokeWidth="3" strokeLinecap="round" />
        <circle cx="150" cy="140" r="7" fill="#67e8f9" />
      </g>
      <text x="30" y="158" fill="#5a7396" fontSize="11">garbage time</text>
      <text x="270" y="158" fill="#67e8f9" fontSize="11" textAnchor="end">ice cold</text>
    </svg>
  );
}

export default function HeroScreen({ onEnter }) {
  const [headline, setHeadline] = useState(null);
  const [flagship, setFlagship] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    loadHeadline().then(setHeadline).catch(() => setError(true));
    loadIndex()
      .then((idx) => setFlagship(idx.find((p) => p.player_id === FLAGSHIP_ID)))
      .catch(() => {});
  }, []);

  return (
    <div className="hero">
      <p className="hero-kicker">AQX Sports Analytics Data Bowl 2.0</p>
      <h1 className="hero-title">
        ICE IN HIS <span className="hero-veins">VEINS</span>
      </h1>
      <p className="hero-sub">
        The Pressure Fingerprint — how every NFL quarterback actually performs
        as the game gets colder, with the uncertainty shown, not hidden.
      </p>

      <LeverageGauge />

      <div className="hero-headline">
        {headline ? (
          <p>{headline.sentence}</p>
        ) : error ? (
          <p>Data failed to load — refresh to retry.</p>
        ) : (
          <p className="hero-loading">Computing leverage…</p>
        )}
      </div>

      <button className="hero-cta" onClick={onEnter}>
        See the fingerprints →
      </button>

      {flagship && (
        <button className="hero-flagship" onClick={onEnter}>
          {flagship.headshot_url && (
            <img src={flagship.headshot_url} alt="" className="flagship-headshot" />
          )}
          <span>
            <span className="flagship-label">Flagship fingerprint</span>
            <span className="flagship-name">
              {flagship.player_name} · {flagship.team}
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
