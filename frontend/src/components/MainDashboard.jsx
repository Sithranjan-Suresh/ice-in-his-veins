import { useEffect, useState } from "react";
import { loadIndex, loadPlayer } from "../lib/data";
import { METRICS } from "../lib/format";
import PlayerSelector from "./PlayerSelector";
import FingerprintChart from "./FingerprintChart";
import ShrinkageToggle from "./ShrinkageToggle";
import InsightPanel from "./InsightPanel";
import MethodologyCard from "./MethodologyCard";
import "./MainDashboard.css";

const DEFAULT_PLAYER = "00-0039918"; // Caleb Williams — the flagship

export default function MainDashboard({ onBackToHero }) {
  const [index, setIndex] = useState(null);
  const [selected, setSelected] = useState([DEFAULT_PLAYER]);
  const [playerData, setPlayerData] = useState({});
  const [metric, setMetric] = useState("epa");
  const [shrunk, setShrunk] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (error) return;
    loadIndex().then(setIndex).catch((e) => setError(e.message));
  }, [error]);

  useEffect(() => {
    if (error) return;
    selected.forEach((pid) => {
      if (!playerData[pid]) {
        loadPlayer(pid)
          .then((d) => setPlayerData((prev) => ({ ...prev, [pid]: d })))
          .catch((e) => setError(e.message));
      }
    });
  }, [selected, playerData, error]);

  const toggle = (pid) =>
    setSelected((prev) =>
      prev.includes(pid) ? prev.filter((x) => x !== pid) : [...prev, pid]
    );

  const players = selected.map((pid) => playerData[pid]).filter(Boolean);

  if (error) {
    return (
      <div className="dash-error">
        <p>Couldn't load the data: {error}</p>
        <button className="film-cta" onClick={() => setError(null)}>Try again</button>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dash-header">
        <button className="back-link" onClick={onBackToHero}>↑ Back to the top</button>
        <h2>Pressure Fingerprints</h2>
        <p className="dash-sub">
          Pick up to three quarterbacks. Each curve shows performance by leverage
          tier. The shaded bands are 95% confidence intervals.
        </p>
      </header>

      {index ? (
        <PlayerSelector index={index} selected={selected} onToggle={toggle} />
      ) : (
        <div className="dash-skeleton">Loading players…</div>
      )}

      <div className="dash-controls">
        <div className="metric-toggle" role="tablist">
          {Object.entries(METRICS).map(([key, m]) => (
            <button
              key={key}
              role="tab"
              aria-selected={metric === key}
              className={`metric-btn ${metric === key ? "active" : ""}`}
              onClick={() => setMetric(key)}
              title={m.longLabel}
            >
              {m.label}
            </button>
          ))}
        </div>
        <ShrinkageToggle shrunk={shrunk} onChange={setShrunk} />
      </div>

      {selected.length > 0 && players.length < selected.length ? (
        <div className="dash-skeleton chart-skeleton">Drawing fingerprint…</div>
      ) : (
        <FingerprintChart players={players} metric={metric} shrunk={shrunk} />
      )}

      <div className="dash-lower">
        <InsightPanel players={players} />
        <MethodologyCard />
      </div>
    </div>
  );
}
