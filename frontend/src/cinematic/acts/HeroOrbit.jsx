// Act I — HERO ORBIT. Scroll-scrubbed hero: when the generated Seedance orbit
// frames exist they scrub 1:1 with scroll; until then the master hero image
// orbits procedurally (parallax tilt + a rotating volumetric light sweep).
// The headline, gauge, and flagship chip preserve every feature of the
// original HeroScreen.
import { useEffect, useRef, useState } from "react";
import CinemaSection from "../CinemaSection";
import useProgressFrame, { seg, easeOut } from "../useProgressFrame";
import { loadHeadline, loadIndex } from "../../lib/data";
import { LeverageGauge } from "../../components/HeroScreen";

const FLAGSHIP_ID = "00-0039918"; // Caleb Williams

function Stage({ progressRef, active, asset, heroImage, headline, flagship, onEnter }) {
  const imgWrapRef = useRef(null);
  const sweepRef = useRef(null);
  const titleRef = useRef(null);
  const headlineRef = useRef(null);
  const lowerRef = useRef(null);
  const hintRef = useRef(null);
  const [imgOk, setImgOk] = useState(true);

  useProgressFrame(progressRef, active, (p) => {
    const orbit = p * 360;
    if (imgWrapRef.current) {
      const tilt = Math.sin(p * Math.PI * 2) * 6;
      const scale = 1.18 - 0.08 * easeOut(seg(p, 0, 0.5));
      imgWrapRef.current.style.transform =
        `perspective(1200px) rotateY(${tilt}deg) scale(${scale})`;
    }
    if (sweepRef.current) {
      sweepRef.current.style.transform = `rotate(${orbit}deg)`;
    }
    if (titleRef.current) {
      const t = easeOut(seg(p, 0, 0.22));
      titleRef.current.style.opacity = t;
      titleRef.current.style.letterSpacing = `${0.35 - 0.2 * t}em`;
    }
    if (headlineRef.current) {
      const t = easeOut(seg(p, 0.3, 0.52));
      headlineRef.current.style.opacity = t;
      headlineRef.current.style.transform = `translateY(${(1 - t) * 28}px)`;
    }
    if (lowerRef.current) {
      const t = easeOut(seg(p, 0.55, 0.8));
      lowerRef.current.style.opacity = t;
      lowerRef.current.style.transform = `translateY(${(1 - t) * 32}px)`;
    }
    if (hintRef.current) {
      hintRef.current.style.opacity = String(Math.max(0, 1 - seg(p, 0, 0.08) * 1.2));
    }
  });

  return (
    <div className="hero-orbit">
      {asset.type === "none" && (
        <div className="hero-orbit-backdrop" ref={imgWrapRef}>
          {imgOk && heroImage ? (
            <img
              src={heroImage}
              alt=""
              className="hero-orbit-img"
              onError={() => setImgOk(false)}
            />
          ) : (
            <div className="hero-orbit-silhouette" />
          )}
          <div className="hero-orbit-sweep" ref={sweepRef} />
        </div>
      )}
      <div className="hero-orbit-vignette" />

      <div className="hero-orbit-content">
        <p className="film-kicker">AQX Sports Analytics Data Bowl 2.0</p>
        <h1 className="film-title" ref={titleRef}>
          ICE IN HIS <span className="film-title-veins">VEINS</span>
        </h1>

        <div className="hero-orbit-headline" ref={headlineRef}>
          {headline ? (
            <p>{headline.sentence}</p>
          ) : (
            <p className="film-loading">Computing leverage…</p>
          )}
        </div>

        <div className="hero-orbit-lower" ref={lowerRef}>
          <LeverageGauge />
          <div className="hero-orbit-actions">
            <button className="film-cta" onClick={onEnter}>
              See the fingerprints ↓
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
    <CinemaSection id="hero" asset={asset} length={2.6} className="act-hero">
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
