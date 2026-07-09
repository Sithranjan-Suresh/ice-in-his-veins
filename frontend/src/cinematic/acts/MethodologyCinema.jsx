// Act VI — NOTHING HIDDEN. The statistical machinery as a luxury gallery:
// the real formulas float on glass, and empirical-Bayes shrinkage is shown,
// not explained — a scatter of noisy estimates converges toward the league
// mean as scroll advances. The full plain-language card stays in the
// dashboard above; this is its cinematic echo.
import { useEffect, useRef, useState } from "react";
import CinemaSection from "../CinemaSection";
import useProgressFrame, { seg, easeOut, easeInOut } from "../useProgressFrame";
import { loadShrinkageProof } from "../../lib/data";

function mulberry(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FORMULAS = [
  { key: "leverage", label: "the leverage score", text: "L = 10 · (close · tight · urgent · critical)¼" },
  { key: "weight", label: "trust in the sample", text: "w = n / (n + k)" },
  { key: "shrunk", label: "the honest estimate", text: "θ̂ = w·raw + (1 − w)·league" },
  { key: "band", label: "the uncertainty", text: "θ̂ ± 1.96 · σ/√(n + k)" },
];

function Stage({ progressRef, active, proof }) {
  const canvasRef = useRef(null);
  const chipRefs = useRef([]);
  const titleRef = useRef(null);
  const lineRef = useRef(null);
  const proofRef = useRef(null);
  const dotsRef = useRef(null);

  useEffect(() => {
    const rand = mulberry(9);
    dotsRef.current = Array.from({ length: 90 }, () => ({
      x: rand(), y: rand(), r: 1 + rand() * 2, drift: rand() * Math.PI * 2,
    }));
    const canvas = canvasRef.current;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      canvas.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useProgressFrame(progressRef, active, (p) => {
    if (titleRef.current) {
      const t = easeOut(seg(p, 0.02, 0.2));
      titleRef.current.style.opacity = t;
      titleRef.current.style.transform = `translateY(${(1 - t) * 24}px)`;
    }
    chipRefs.current.forEach((el, i) => {
      if (!el) return;
      const t = easeOut(seg(p, 0.12 + i * 0.08, 0.32 + i * 0.08));
      const float = Math.sin(p * Math.PI * 4 + i * 1.7) * 6;
      el.style.opacity = t;
      el.style.transform =
        `translateY(${(1 - t) * 40 + float}px) rotateX(${(1 - t) * 18}deg)`;
    });

    // shrinkage, animated: noisy estimates converge to the league line
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    const converge = easeInOut(seg(p, 0.45, 0.85));
    const cy = h * 0.62;
    ctx.strokeStyle = "rgba(143, 168, 199, 0.5)";
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(w * 0.18, cy);
    ctx.lineTo(w * 0.82, cy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(103, 232, 249, 0.85)";
    for (const d of dotsRef.current || []) {
      const x = w * 0.18 + d.x * w * 0.64;
      const scatterY = cy + (d.y - 0.5) * h * 0.34 + Math.sin(d.drift + p * 6) * 3;
      const y = scatterY + (cy - scatterY) * converge * (0.65 + 0.35 * d.x);
      ctx.globalAlpha = 0.35 + 0.5 * converge;
      ctx.beginPath();
      ctx.arc(x, y, d.r * (1 - converge * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (lineRef.current) {
      const t = easeOut(seg(p, 0.55, 0.72));
      lineRef.current.style.opacity = t;
      lineRef.current.style.transform = `translateY(${(1 - t) * 20}px)`;
    }
    if (proofRef.current) {
      const t = easeOut(seg(p, 0.78, 0.97));
      proofRef.current.style.opacity = t;
      proofRef.current.style.transform = `translateY(${(1 - t) * 24}px)`;
    }
  });

  return (
    <div className="method-stage">
      <canvas ref={canvasRef} className="cinema-media" aria-hidden="true" />
      <header className="act-head" ref={titleRef}>
        <p className="act-tier">APPENDIX · THE MATH</p>
        <h2 className="act-name">Nothing <em>hidden</em></h2>
      </header>
      <div className="method-chips">
        {FORMULAS.map((f, i) => (
          <div
            key={f.key}
            className="glass-panel method-chip"
            ref={(el) => { chipRefs.current[i] = el; }}
          >
            <span className="method-chip-label">{f.label}</span>
            <span className="method-chip-formula mono">{f.text}</span>
          </div>
        ))}
      </div>
      <p className="film-line method-line" ref={lineRef}>
        Small samples lie. <em>We shrink them toward the truth — visibly.</em>
      </p>
      {proof && (
        <div className="method-proof" ref={proofRef}>
          <span className="method-proof-ratio mono">{proof.overstatement_ratio}×</span>
          <p className="method-proof-text">
            The naive stat at the coldest tier overstates real separation between
            QBs by about <strong>{proof.overstatement_ratio}×</strong> — {proof.raw_spread.toFixed(1)}
            pts of raw CPOE spread shrinks to {proof.shrunk_spread.toFixed(1)} once honestly corrected.
            That's not a claim. It's this app's own numbers, before and after.
          </p>
        </div>
      )}
    </div>
  );
}

export default function MethodologyCinema({ asset }) {
  const [proof, setProof] = useState(null);
  useEffect(() => {
    loadShrinkageProof().then(setProof).catch(() => {});
  }, []);

  return (
    <CinemaSection id="methodology" asset={asset} length={2.1} className="act-method">
      {({ progressRef, active }) => (
        <Stage progressRef={progressRef} active={active} proof={proof} />
      )}
    </CinemaSection>
  );
}
