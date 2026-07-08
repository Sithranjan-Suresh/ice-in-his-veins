// Act IV — THE PRESSURE FINGERPRINT. Thousands of glowing particles assemble
// into the flagship QB's actual shrunk EPA curve — real data, not an
// illustration — with the confidence band condensing as a translucent ribbon.
// This act hands off directly into the live analytics dashboard below it.
import { useEffect, useMemo, useRef, useState } from "react";
import CinemaSection from "../CinemaSection";
import useProgressFrame, { seg, easeOut, easeInOut } from "../useProgressFrame";
import { loadPlayer } from "../../lib/data";

const FLAGSHIP_ID = "00-0039918"; // Caleb Williams
const N_PARTICLES = 1400;

function mulberry(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Catmull-Rom interpolation through the 5 bin points so the assembled curve
// matches the smooth line the dashboard chart draws.
function sampleCurve(points, t) {
  const n = points.length - 1;
  const x = t * n;
  const i = Math.min(n - 1, Math.floor(x));
  const u = x - i;
  const p0 = points[Math.max(0, i - 1)];
  const p1 = points[i];
  const p2 = points[i + 1];
  const p3 = points[Math.min(n, i + 2)];
  const interp = (a, b, c, d) =>
    0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u +
      (-a + 3 * b - 3 * c + d) * u * u * u);
  return [interp(p0[0], p1[0], p2[0], p3[0]), interp(p0[1], p1[1], p2[1], p3[1])];
}

function Stage({ progressRef, active, player }) {
  const canvasRef = useRef(null);
  const titleRef = useRef(null);
  const captionRef = useRef(null);
  const particlesRef = useRef(null);

  const geometry = useMemo(() => {
    if (!player) return null;
    const bins = player.bins;
    const values = bins.map((b) => b.epa_per_play_shrunk);
    const los = bins.map((b) => b.confidence_interval_epa[0]);
    const his = bins.map((b) => b.confidence_interval_epa[1]);
    const min = Math.min(...los);
    const max = Math.max(...his);
    const ny = (v) => 1 - (v - min) / (max - min || 1); // 0 top .. 1 bottom
    return {
      curve: values.map((v, i) => [i / 4, ny(v)]),
      lo: los.map((v, i) => [i / 4, ny(v)]),
      hi: his.map((v, i) => [i / 4, ny(v)]),
    };
  }, [player]);

  useEffect(() => {
    const rand = mulberry(41);
    particlesRef.current = Array.from({ length: N_PARTICLES }, () => ({
      sx: rand(), sy: rand(),                       // scattered start (normalized)
      t: rand(),                                     // position along the curve
      jitter: (rand() - 0.5) * 0.012,
      r: 0.5 + rand() * 1.7,
      a: 0.3 + rand() * 0.7,
      band: rand() < 0.35,                           // 35% form the CI ribbon
      bandY: rand(),
      delay: rand() * 0.25,                          // staggered convergence
    }));
  }, []);

  useEffect(() => {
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
    const canvas = canvasRef.current;
    if (!canvas || !geometry) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const mx = w * 0.14;
    const my = h * 0.26;
    const pw = w - mx * 2;
    const ph = h - my * 2;

    ctx.clearRect(0, 0, w, h);

    const converge = easeInOut(seg(p, 0.05, 0.62));
    const rotate = Math.sin(p * Math.PI * 2) * 0.06; // subtle 3D sway
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.transform(1, rotate * 0.4, rotate, 1, 0, 0);
    ctx.translate(-w / 2, -h / 2);

    const parts = particlesRef.current || [];
    ctx.shadowColor = "rgba(103, 232, 249, 0.8)";
    for (const part of parts) {
      const local = easeOut(seg(converge, part.delay, 1));
      let tx;
      let ty;
      if (part.band) {
        const [xl, yl] = sampleCurve(geometry.lo, part.t);
        const [, yh] = sampleCurve(geometry.hi, part.t);
        tx = xl;
        ty = yh + (yl - yh) * part.bandY;
      } else {
        const [cx, cy] = sampleCurve(geometry.curve, part.t);
        tx = cx;
        ty = cy + part.jitter;
      }
      const x = mx + (part.sx + (tx - part.sx) * local) * pw;
      const y = my + (part.sy + (ty - part.sy) * local) * ph;
      const settled = local > 0.98;
      ctx.globalAlpha = part.a * (part.band ? 0.28 : 0.85) * (0.35 + 0.65 * local);
      ctx.shadowBlur = settled && !part.band ? 8 : 0;
      ctx.fillStyle = part.band ? "rgba(56, 189, 248, 0.8)" : "rgba(165, 233, 255, 0.95)";
      ctx.beginPath();
      ctx.arc(x, y, part.r * (part.band ? 0.8 : 1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // once assembled, trace the definitive line over the particles
    const trace = seg(p, 0.66, 0.86);
    if (trace > 0) {
      ctx.beginPath();
      const steps = 90;
      const upTo = Math.max(2, Math.floor(steps * trace));
      for (let i = 0; i <= upTo; i++) {
        const [cx, cy] = sampleCurve(geometry.curve, i / steps);
        const x = mx + cx * pw;
        const y = my + cy * ph;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(103, 232, 249, 0.95)";
      ctx.lineWidth = 2.5;
      ctx.shadowColor = "rgba(103, 232, 249, 0.9)";
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // bin markers light up
      geometry.curve.forEach(([cx, cy], i) => {
        if (trace > (i + 1) / 6) {
          ctx.beginPath();
          ctx.arc(mx + cx * pw, my + cy * ph, 4, 0, Math.PI * 2);
          ctx.fillStyle = "#e6f1ff";
          ctx.fill();
        }
      });
    }
    ctx.restore();

    if (titleRef.current) {
      const t = easeOut(seg(p, 0.05, 0.3));
      titleRef.current.style.opacity = t;
      titleRef.current.style.transform = `translateY(${(1 - t) * 26}px)`;
    }
    if (captionRef.current) {
      const t = easeOut(seg(p, 0.7, 0.9));
      captionRef.current.style.opacity = t;
      captionRef.current.style.transform = `translateY(${(1 - t) * 20}px)`;
    }
  });

  return (
    <div className="fingerprint-stage">
      <canvas ref={canvasRef} className="cinema-media" aria-hidden="true" />
      <header className="act-head" ref={titleRef}>
        <p className="act-tier">L4 · HIGH LEVERAGE</p>
        <h2 className="act-name">The pressure <em>fingerprint</em></h2>
      </header>
      <p className="film-line fingerprint-caption" ref={captionRef}>
        {player ? `${player.player_name}'s actual curve — EPA per play across five
        leverage tiers, confidence band and all.` : ""}
      </p>
    </div>
  );
}

export default function FingerprintReveal({ asset }) {
  const [player, setPlayer] = useState(null);
  useEffect(() => {
    loadPlayer(FLAGSHIP_ID).then(setPlayer).catch(() => {});
  }, []);

  return (
    <CinemaSection id="fingerprint" asset={asset} length={2.6} className="act-fingerprint">
      {({ progressRef, active }) => (
        <Stage progressRef={progressRef} active={active} player={player} />
      )}
    </CinemaSection>
  );
}
