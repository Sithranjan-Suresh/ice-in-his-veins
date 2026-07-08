// The film. One continuous scroll: four pinned cinematic acts carry the
// story, the full interactive dashboard (every original feature intact) is
// the analytical heart, and two more acts close the argument. Each act's
// visuals come from the cinematic manifest — generated Seedance sequences
// when present, procedural ice otherwise.
import { useEffect, useRef, useState } from "react";
import useSmoothScroll from "./cinematic/useSmoothScroll";
import useDashboardReveal from "./cinematic/useDashboardReveal";
import { loadManifest } from "./cinematic/manifest";
import IceParticles from "./cinematic/IceParticles";
import BroadcastFrame from "./cinematic/BroadcastFrame";
import HeroOrbit from "./cinematic/acts/HeroOrbit";
import Veins from "./cinematic/acts/Veins";
import PressureSpace from "./cinematic/acts/PressureSpace";
import FingerprintReveal from "./cinematic/acts/FingerprintReveal";
import ComparisonCinema from "./cinematic/acts/ComparisonCinema";
import MethodologyCinema from "./cinematic/acts/MethodologyCinema";
import Finale from "./cinematic/acts/Finale";
import MainDashboard from "./components/MainDashboard";
import "./cinematic/cinematic.css";

export default function App() {
  const lenisRef = useSmoothScroll();
  const dashWrapRef = useRef(null);
  const [manifest, setManifest] = useState(null);

  useDashboardReveal(dashWrapRef, !!manifest);

  useEffect(() => {
    loadManifest().then(setManifest);
  }, []);

  const scrollTo = (target) => {
    if (lenisRef.current) lenisRef.current.scrollTo(target, { duration: 1.6 });
    else document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
  };

  if (!manifest) return <div className="film" />;
  const slots = manifest.slots;

  return (
    <div className="film">
      <IceParticles />
      <BroadcastFrame />

      <HeroOrbit
        asset={slots.hero_orbit}
        heroImage={manifest.heroImage}
        onEnter={() => scrollTo("#dashboard")}
      />
      <Veins asset={slots.veins} />
      <PressureSpace asset={slots.pressure_space} />
      <FingerprintReveal asset={slots.fingerprint} />

      <section className="film-dashboard" id="dashboard" ref={dashWrapRef}>
        <MainDashboard onBackToHero={() => scrollTo("#hero")} />
      </section>

      <ComparisonCinema asset={slots.comparison} />
      <MethodologyCinema asset={slots.methodology} />
      <Finale onExplore={() => scrollTo("#dashboard")} />
    </div>
  );
}
