// Act I — THE CELEBRATION. The real broadcast frame, graded cold, composed
// like a film poster: Caleb right of center, the credit block set lower-left.
// Scroll performs a slow push-in on the photo while the title, headline, and
// actions stagger up. If a generated orbit sequence ever lands in the
// manifest, it scrubs behind everything instead.
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import CinemaSection from "../CinemaSection";
import useProgressFrame, { seg } from "../useProgressFrame";
import { loadHeadline, loadIndex } from "../../lib/data";
import { LeverageGauge } from "../../components/HeroScreen";

const FLAGSHIP_ID = "00-0039918"; // Caleb Williams

function Stage({ progressRef, active, asset, heroImage, headline, flagship, onEnter }) {
  const photoRef = useRef(null);
  const creditRef = useRef(null);
  const hintRef = useRef(null);
  const enteredRef = useRef(false);
  const [imgOk, setImgOk] = useState(true);

  // entrance plays on load — a judge landing cold sees the full credit block
  // stagger in without touching the scroll wheel
  useEffect(() => {
    if (enteredRef.current || !headline) return;
    enteredRef.current = true;
    const targets = creditRef.current?.children;
    if (!targets) return;
    gsap.to(targets, {
      autoAlpha: 1,
      y: 0,
      duration: 1.15,
      ease: "power3.out",
      stagger: 0.14,
      delay: 0.25,
    });
  }, [headline]);

  // scroll drives the camera: slow push-in toward the veins tap, then the
  // credit block lifts away as the film moves to Act II
  useProgressFrame(progressRef, active, (p) => {
    if (photoRef.current) {
      const scale = 1.06 + 0.12 * p;
      photoRef.current.style.transform =
        `scale(${scale}) translate(${-2 - 4 * p}%, ${-1 - 3 * p}%)`;
    }
    if (creditRef.current) {
      const exit = seg(p, 0.55, 0.85);
      creditRef.current.style.opacity = String(1 - exit);
      creditRef.current.style.transform = `translateY(${-46 * exit}px)`;
    }
    if (hintRef.current) {
      hintRef.current.style.opacity = String(Math.max(0, 1 - seg(p, 0, 0.08) * 1.4));
    }
  });

  return (
    <div className="hero-poster">
      {asset.type === "none" && (
        <div className="hero-photo-wrap">
          {imgOk && heroImage ? (
            <img
              src={heroImage}
              alt="Caleb Williams taps his forearm — the ice-in-his-veins celebration"
              className="hero-photo"
              ref={photoRef}
              onError={() => setImgOk(false)}
            />
          ) : (
            <div className="hero-photo-fallback" ref={photoRef} />
          )}
          <div className="hero-grade" />
          <div className="hero-ice-light" />
        </div>
      )}
      <div className="hero-poster-vignette" />

      <div className="hero-credit" ref={creditRef}>
        <p className="hero-kicker-mono">
          CALEB WILLIAMS · CHICAGO · <em>THE VEINS TAP</em>
        </p>
        <h1 className="hero-poster-title">
          ICE IN<br />HIS VEINS<span className="heat-dot" aria-hidden="true" />
        </h1>
        <div className="hero-poster-headline">
          {headline ? (
            <p>{headline.sentence}</p>
          ) : (
            <p className="film-loading">Computing leverage…</p>
          )}
        </div>
        <div className="hero-poster-lower">
          <button className="film-cta" onClick={onEnter}>
            See the fingerprints
          </button>
          {flagship && (
            <button className="film-flagship" onClick={onEnter}>
              {flagship.headshot_url && (
                <img src={flagship.headshot_url} alt="" className="film-flagship-headshot" />
              )}
              <span>
                <span className="film-flagship-label">Flagship fingerprint</span>
                <span className="film-flagship-name">
                  {flagship.player_name} · {flagship.team}
                </span>
              </span>
            </button>
          )}
          <div className="hero-gauge-slot">
            <LeverageGauge progressRef={progressRef} />
          </div>
        </div>
      </div>

      <div className="scroll-hint" ref={hintRef}>
        <span>scroll</span>
        <div className="scroll-hint-line" />
      </div>
    </div>
  );
}

export default function HeroOrbit({ asset, heroImage, onEnter }) {
  const [headline, setHeadline] = useState(null);
  const [flagship, setFlagship] = useState(null);

  useEffect(() => {
    loadHeadline().then(setHeadline).catch(() => {});
    loadIndex()
      .then((idx) => setFlagship(idx.find((p) => p.player_id === FLAGSHIP_ID)))
      .catch(() => {});
  }, []);

  return (
    <CinemaSection id="hero" asset={asset} length={2} className="act-hero">
      {({ progressRef, active }) => (
        <Stage
          progressRef={progressRef}
          active={active}
          asset={asset}
          heroImage={heroImage}
          headline={headline}
          flagship={flagship}
          onEnter={onEnter}
        />
      )}
    </CinemaSection>
  );
}
