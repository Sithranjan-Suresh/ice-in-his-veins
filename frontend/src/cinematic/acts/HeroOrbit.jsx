// Act I — THE CELEBRATION. The photo is the first impression: on load, just
// Caleb, full frame, nothing overlapping him. Scrolling is what reveals the
// title and the rest of the credit block — the film waits for the viewer to
// engage instead of dumping everything on them at once. If a generated
// orbit sequence ever lands in the manifest, it scrubs behind everything.
import { useEffect, useRef, useState } from "react";
import CinemaSection from "../CinemaSection";
import useProgressFrame, { seg, easeOut } from "../useProgressFrame";
import { loadHeadline, loadIndex } from "../../lib/data";
import { LeverageGauge } from "../../components/HeroScreen";

const FLAGSHIP_ID = "00-0039918"; // Caleb Williams

function Stage({ progressRef, active, asset, heroImage, headline, flagship, onEnter }) {
  const photoRef = useRef(null);
  const kickerRef = useRef(null);
  const titleRef = useRef(null);
  const headlineRef = useRef(null);
  const lowerRef = useRef(null);
  const hintRef = useRef(null);
  const [imgOk, setImgOk] = useState(true);

  // scroll drives the camera (slow push-in toward the veins tap) and reveals
  // the credit block in sequence, then lifts it away as the film moves to
  // Act II — nothing but the photo shows until the viewer starts scrolling
  useProgressFrame(progressRef, active, (p) => {
    if (photoRef.current) {
      const scale = 1.06 + 0.12 * p;
      photoRef.current.style.transform =
        `scale(${scale}) translate(${-2 - 4 * p}%, ${-1 - 3 * p}%)`;
    }

    const rise = (el, a, b, dist = 32) => {
      if (!el) return;
      const t = easeOut(seg(p, a, b));
      const exit = easeOut(seg(p, 0.62, 0.88));
      el.style.opacity = String(t * (1 - exit));
      el.style.transform = `translateY(${(1 - t) * dist - exit * 40}px)`;
    };
    rise(kickerRef.current, 0.03, 0.14, 20);
    rise(titleRef.current, 0.08, 0.24, 40);
    rise(headlineRef.current, 0.2, 0.34);
    rise(lowerRef.current, 0.28, 0.42);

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

      <div className="hero-credit">
        <p className="hero-kicker-mono" ref={kickerRef}>
          CALEB WILLIAMS · CHICAGO · <em>THE VEINS TAP</em>
        </p>
        <h1 className="hero-poster-title" ref={titleRef}>
          ICE IN<br />HIS VEINS<span className="heat-dot" aria-hidden="true" />
        </h1>
        <div className="hero-poster-headline" ref={headlineRef}>
          {headline ? (
            <p>{headline.sentence}</p>
          ) : (
            <p className="film-loading">Computing leverage…</p>
          )}
        </div>
        <div className="hero-poster-lower" ref={lowerRef}>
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
