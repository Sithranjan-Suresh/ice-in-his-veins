// The signature device: the whole page is framed as a broadcast. Two fixed
// letterbox bars carry mono telemetry, and the leverage readout climbs from
// L1 to L5 as you scroll — the page enacts the metric it argues for. A film
// grain layer sits over everything to kill the flat-CSS look.
import { useEffect, useRef } from "react";

const TIERS = [
  [0.0, "L1 · GARBAGE TIME"],
  [0.2, "L2 · LOW"],
  [0.4, "L3 · MEDIUM"],
  [0.6, "L4 · HIGH"],
  [0.8, "L5 · ICE COLD"],
];

const ACT_LABELS = {
  hero: "ACT I · THE CELEBRATION",
  veins: "ACT II · IN THE BLOOD",
  pressure: "ACT III · DATA, SUSPENDED",
  fingerprint: "ACT IV · THE FINGERPRINT",
  dashboard: "THE FINGERPRINT ROOM",
  comparison: "ACT V · ICE VS. HEAT",
  methodology: "ACT VI · THE MATH",
  finale: "CLOSING ARGUMENT",
};

// tiny SVG noise tile, inlined so there's no network fetch
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

export default function BroadcastFrame() {
  const levRef = useRef(null);
  const fillRef = useRef(null);
  const tierRef = useRef(null);
  const actRef = useRef(null);

  useEffect(() => {
    let raf = 0;
    let lastAct = "";
    const sections = () => [...document.querySelectorAll("[id]")].filter((el) => ACT_LABELS[el.id]);
    let cached = sections();
    const refreshCache = () => { cached = sections(); };
    const mo = new MutationObserver(refreshCache);
    mo.observe(document.body, { childList: true, subtree: true });

    let max = 1;
    let lastSlow = 0;
    let lastY = -1;
    const measure = () => { max = document.documentElement.scrollHeight - window.innerHeight; };
    measure();
    window.addEventListener("resize", measure);

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const y = window.scrollY;
      if (y === lastY && now - lastSlow < 400) return;
      lastY = y;
      const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      if (levRef.current) levRef.current.textContent = `LEV ${(p * 10).toFixed(1)}`;
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${p})`;

      // slow lane: tier label, act label, page-height re-measure (~4Hz)
      if (now - lastSlow < 250) return;
      lastSlow = now;
      measure();
      if (tierRef.current) {
        let label = TIERS[0][1];
        for (const [threshold, name] of TIERS) if (p >= threshold) label = name;
        tierRef.current.textContent = label;
      }
      const mid = window.innerHeight / 2;
      let current = "";
      for (const el of cached) {
        const r = el.getBoundingClientRect();
        if (r.top <= mid && r.bottom >= mid) { current = el.id; break; }
      }
      if (current && current !== lastAct && actRef.current) {
        lastAct = current;
        actRef.current.textContent = ACT_LABELS[current];
      }
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); mo.disconnect(); window.removeEventListener("resize", measure); };
  }, []);

  return (
    <>
      <div className="bframe bframe-top" aria-hidden="true">
        <span className="bframe-mark">ICE IN HIS VEINS</span>
        <span className="bframe-tele">
          <span ref={levRef}>LEV 0.0</span>
          <span className="bframe-gauge"><span className="bframe-gauge-fill" ref={fillRef} /></span>
          <span ref={tierRef}>L1 · GARBAGE TIME</span>
        </span>
      </div>
      <div className="bframe bframe-bottom" aria-hidden="true">
        <span ref={actRef}>ACT I · THE CELEBRATION</span>
        <span>AQX DATA BOWL 2.0</span>
      </div>
      <div className="film-grain" aria-hidden="true" style={{ backgroundImage: GRAIN }} />
    </>
  );
}
