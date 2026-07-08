import { useState } from "react";
import HeroScreen from "./components/HeroScreen";
import MainDashboard from "./components/MainDashboard";

export default function App() {
  const [view, setView] = useState("hero");

  return view === "hero" ? (
    <HeroScreen onEnter={() => setView("dashboard")} />
  ) : (
    <MainDashboard onBackToHero={() => setView("hero")} />
  );
}
