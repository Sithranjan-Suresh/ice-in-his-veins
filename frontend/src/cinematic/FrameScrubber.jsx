// Scroll-scrubbed frame sequence on canvas — the Awwwards staple. Given a
// frame sequence manifest entry ({ base, count, ext, pad }), lazily preloads
// frames when the section approaches the viewport and paints the frame that
// matches current scroll progress, cover-fitted to the canvas.
import { useEffect, useRef } from "react";

function coverDraw(ctx, img, w, h) {
  const ir = img.width / img.height;
  const cr = w / h;
  let dw = w;
  let dh = h;
  if (ir > cr) dw = h * ir;
  else dh = w / ir;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

export default function FrameScrubber({ asset, progressRef, active }) {
  const canvasRef = useRef(null);
  const framesRef = useRef([]);
  const loadedRef = useRef(false);
  const lastDrawnRef = useRef(-1);

  // lazy preload once the section first activates
  useEffect(() => {
    if (!active || loadedRef.current) return;
    loadedRef.current = true;
    const { base, count, ext = "webp", pad = 4 } = asset;
    framesRef.current = Array.from({ length: count }, (_, i) => {
      const img = new Image();
      img.src = `${base}${String(i).padStart(pad, "0")}.${ext}`;
      return img;
    });
  }, [active, asset]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      lastDrawnRef.current = -1;
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const frames = framesRef.current;
      if (!frames.length) return;
      const idx = Math.min(
        frames.length - 1,
        Math.round((progressRef.current || 0) * (frames.length - 1))
      );
      if (idx === lastDrawnRef.current) return;
      const img = frames[idx];
      if (!img.complete || !img.naturalWidth) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      coverDraw(ctx, img, canvas.width, canvas.height);
      lastDrawnRef.current = idx;
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [progressRef]);

  return <canvas ref={canvasRef} className="cinema-media" aria-hidden="true" />;
}
