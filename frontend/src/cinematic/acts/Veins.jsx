// Act II — ICE IN HIS VEINS. Procedural fallback: a branching vein network
// grows and glows across the stage as scroll advances, then the veins hand
// off to the language of analytics — the metric names surface at the branch
// tips. When the generated macro sequence exists it plays behind instead.
import { useEffect, useRef } from "react";
import CinemaSection from "../CinemaSection";
import useProgressFrame, { seg, easeOut, easeInOut } from "../useProgressFrame";

const WORDS = ["EPA", "WIN PROBABILITY", "CPOE", "PRESSURE", "LEVERAGE"];

// deterministic pseudo-random so the vein network is stable between renders
function mulberry(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildVeins(w, h) {
  const rand = mulberry(77);
  const branches = [];
  const grow = (x, y, angle, len, width, depth) => {
    if (depth > 5 || len < 18) return;
    const pts = [[x, y]];
    let cx = x;
    let cy = y;
    let a = angle;
    const segments = 6;
    for (let i = 0; i < segments; i++) {
      a += (rand() - 0.5) * 0.55;
      cx += Math.cos(a) * (len / segments);
      cy += Math.sin(a) * (len / segments);
      pts.push([cx, cy]);
    }
    branches.push({ pts, width, depth });
    const forks = depth < 2 ? 3 : 2;
    for (let f = 0; f < forks; f++) {
      grow(cx, cy, a + (rand() - 0.5) * 1.5, len * (0.55 + rand() * 0.25), width * 0.62, depth + 1);
    }
  };
  grow(w / 2, h + 40, -Math.PI / 2, h * 0.34, 9, 0);
  return branches;
}

function Stage({ progressRef, active }) {
  const canvasRef = useRef(null);
  const veinsRef = useRef(null);
  const wordRefs = useRef([]);
  const lineRef = useRef(null);
  const headRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      canvas.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
      veinsRef.current = buildVeins(canvas.clientWidth, canvas.clientHeight);
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useProgressFrame(progressRef, active, (p) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const veins = veinsRef.current || [];
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;

    ctx.clearRect(0, 0, w, h);
    const growth = easeInOut(seg(p, 0.05, 0.6));
    const glow = 0.35 + 0.65 * seg(p, 0.3, 0.7);
    const push = 1 + 0.12 * easeOut(seg(p, 0, 1)); // slow camera push

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(push, push);
    ctx.translate(-w / 2, -h / 2);
    ctx.lineCap = "round";
    ctx.shadowColor = "rgba(103, 232, 249, 0.9)";

    for (const b of veins) {
      const reveal = Math.min(1, Math.max(0, growth * 6 - b.depth));
      if (reveal <= 0) continue;
      const n = Math.max(2, Math.ceil(b.pts.length * reveal));
      ctx.beginPath();
      ctx.moveTo(b.pts[0][0], b.pts[0][1]);
      for (let i = 1; i < n; i++) ctx.lineTo(b.pts[i][0], b.pts[i][1]);
      ctx.strokeStyle = `rgba(103, 232, 249, ${(0.9 - b.depth * 0.13) * glow})`;
      ctx.lineWidth = b.width;
      ctx.shadowBlur = 14 * glow;
      ctx.stroke();
    }
    ctx.restore();

    if (headRef.current) {
      const t = easeOut(seg(p, 0.04, 0.22));
      headRef.current.style.opacity = t;
      headRef.current.style.transform = `translateY(${(1 - t) * 24}px)`;
    }

    // veins hand off to analytics vocabulary
    wordRefs.current.forEach((el, i) => {
      if (!el) return;
      const t = easeOut(seg(p, 0.55 + i * 0.055, 0.72 + i * 0.055));
      el.style.opacity = t;
      el.style.transform = `translateY(${(1 - t) * 18}px)`;
    });
    if (lineRef.current) {
      const t = easeOut(seg(p, 0.82, 0.96));
      lineRef.current.style.opacity = t;
      lineRef.current.style.transform = `translateY(${(1 - t) * 24}px)`;
    }
  });

  return (
    <div className="veins-stage">
      <canvas ref={canvasRef} className="cinema-media veins-canvas" aria-hidden="true" />
      <header className="act-head" ref={headRef}>
        <p className="act-tier">LEVERAGE RISING · L2</p>
        <h2 className="act-name">It's in the <em>blood</em></h2>
      </header>
      <div className="veins-words" aria-hidden="true">
        {WORDS.map((wd, i) => (
          <span key={wd} className="veins-word" ref={(el) => { wordRefs.current[i] = el; }}>
            {wd}
          </span>
        ))}
      </div>
      <p className="film-line" ref={lineRef}>
        2023 to 2025 dropbacks, <em>each one scored for pressure.</em>
      </p>
    </div>
  );
}

export default function Veins({ asset }) {
  return (
    <CinemaSection id="veins" asset={asset} length={1.9} className="act-veins">
      {({ progressRef, active }) => <Stage progressRef={progressRef} active={active} />}
    </CinemaSection>
  );
}
