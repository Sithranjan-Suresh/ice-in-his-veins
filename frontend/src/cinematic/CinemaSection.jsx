// Pinned cinematic act. The section is `length` viewport-heights taller than its
// sticky stage, so the browser does the pinning and the act can't drift when
// content above it (the lazy-loaded dashboard) changes height. Scroll position
// inside the section drives a 0..1 progress value. The media layer comes from
// the manifest slot: a frame sequence, a clip, or nothing, in which case the
// act draws its own visuals.
import { useLayoutEffect, useRef, useState } from "react";
import FrameScrubber from "./FrameScrubber";

export default function CinemaSection({ id, asset = { type: "none" }, length = 2, className = "", children }) {
  const sectionRef = useRef(null);
  const videoRef = useRef(null);
  const progressRef = useRef(0);
  const [active, setActive] = useState(false);

  useLayoutEffect(() => {
    const measure = () => {
      const r = sectionRef.current.getBoundingClientRect();
      const range = r.height - window.innerHeight;
      progressRef.current = range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 0;
      setActive(r.top < window.innerHeight && r.bottom > 0);
      const video = videoRef.current;
      if (video && asset.mode === "scrub" && video.duration) {
        video.currentTime = progressRef.current * video.duration;
      }
    };
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [asset.mode]);

  // ambient loop videos only play while on screen
  useLayoutEffect(() => {
    const video = videoRef.current;
    if (!video || asset.mode === "scrub") return;
    if (active) video.play().catch(() => {});
    else video.pause();
  }, [active, asset.mode]);

  return (
    <section
      ref={sectionRef}
      id={id}
      className={`cinema-section ${className}`}
      style={{ height: `${(length + 1) * 100}vh` }}
    >
      <div className="cinema-stage">
        {asset.type === "frames" && (
          <FrameScrubber asset={asset} progressRef={progressRef} active={active} />
        )}
        {asset.type === "video" && (
          <video
            ref={videoRef}
            className="cinema-media"
            src={active || asset.mode === "scrub" ? asset.src : undefined}
            muted
            loop={asset.mode !== "scrub"}
            playsInline
            preload={asset.mode === "scrub" ? "auto" : "none"}
            aria-hidden="true"
          />
        )}
        {children({ progressRef, active })}
      </div>
    </section>
  );
}
