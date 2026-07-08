// Pinned cinematic act. The stage pins for `length` viewport-heights while
// scroll drives a 0..1 progress value. The media layer is chosen by the
// manifest slot: generated frame sequence (scrubbed), generated clip
// (scrubbed or ambient loop), or nothing — the act's procedural fallback
// renders via the children render-prop either way.
import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import FrameScrubber from "./FrameScrubber";

gsap.registerPlugin(ScrollTrigger);

export default function CinemaSection({ id, asset = { type: "none" }, length = 2, className = "", children }) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const videoRef = useRef(null);
  const progressRef = useRef(0);
  const [active, setActive] = useState(false);

  useLayoutEffect(() => {
    const st = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: "top top",
      end: () => `+=${window.innerHeight * length}`,
      pin: stageRef.current,
      pinSpacing: true,
      scrub: true,
      anticipatePin: 1,
      onUpdate: (self) => {
        progressRef.current = self.progress;
        const video = videoRef.current;
        if (video && asset.mode === "scrub" && video.duration) {
          video.currentTime = self.progress * video.duration;
        }
      },
      onToggle: (self) => setActive(self.isActive),
    });
    return () => st.kill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [length]);

  // ambient loop videos only play while pinned — keeps the page at 60fps
  useLayoutEffect(() => {
    const video = videoRef.current;
    if (!video || asset.mode === "scrub") return;
    if (active) video.play().catch(() => {});
    else video.pause();
  }, [active, asset.mode]);

  return (
    <section ref={sectionRef} id={id} className={`cinema-section ${className}`}>
      <div ref={stageRef} className="cinema-stage">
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
