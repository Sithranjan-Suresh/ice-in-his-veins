// Persistent full-page ice particle field. One fixed canvas behind everything;
// particles drift upward with slight sideways sway and react gently to scroll
// velocity. Cheap: ~80 particles, additive glow via pre-rendered sprite.
import { useEffect, useRef } from "react";

const COUNT = 80;

export default function IceParticles() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return undefined;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // pre-rendered soft dot sprite — much cheaper than per-frame gradients
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 32;
    const sctx = sprite.getContext("2d");
    const grad = sctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, "rgba(165, 230, 255, 0.9)");
    grad.addColorStop(0.4, "rgba(103, 232, 249, 0.35)");
    grad.addColorStop(1, "rgba(103, 232, 249, 0)");
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 32, 32);

    let w = 0;
    let h = 0;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const parts = Array.from({ length: COUNT }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.6 + Math.random() * 2.6,
      vy: 0.08 + Math.random() * 0.3,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.002 + Math.random() * 0.006,
      alpha: 0.25 + Math.random() * 0.6,
    }));

    let lastScroll = window.scrollY;
    let scrollVel = 0;
    let raf = 0;
    let running = true;

    const tick = () => {
      if (!running) return;
      const sc = window.scrollY;
      scrollVel += (sc - lastScroll - scrollVel) * 0.08;
      lastScroll = sc;

      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.sway += p.swaySpeed;
        p.x += Math.sin(p.sway) * 0.25;
        p.y -= p.vy + scrollVel * 0.012 * p.r;
        if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w; }
        if (p.y > h + 8) { p.y = -8; p.x = Math.random() * w; }
        if (p.x < -8) p.x = w + 8;
        if (p.x > w + 8) p.x = -8;
        const s = p.r * 6;
        ctx.globalAlpha = p.alpha;
        ctx.drawImage(sprite, p.x - s / 2, p.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onVisibility = () => {
      running = document.visibilityState === "visible";
      if (running) raf = requestAnimationFrame(tick);
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="ice-particles" aria-hidden="true" />;
}
