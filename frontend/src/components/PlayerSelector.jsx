import { MAX_COMPARED_PLAYERS, PLAYER_COLORS } from "../lib/format";
import "./PlayerSelector.css";

// Player cards double as the comparison controls: clicking adds/removes a QB
// from the chart (up to MAX_COMPARED_PLAYERS). A selected card cannot be
// selected twice, which prevents duplicate comparisons by construction.
export default function PlayerSelector({ index, selected, onToggle }) {
  const full = selected.length >= MAX_COMPARED_PLAYERS;

  return (
    <div className="selector">
      {index.map((p) => {
        const pos = selected.indexOf(p.player_id);
        const isSelected = pos !== -1;
        const disabled = !isSelected && full;
        return (
          <button
            key={p.player_id}
            className={`player-card ${isSelected ? "selected" : ""}`}
            style={isSelected ? { "--player-color": PLAYER_COLORS[pos] } : undefined}
            disabled={disabled}
            onClick={() => onToggle(p.player_id)}
            title={disabled ? `Remove a player first (max ${MAX_COMPARED_PLAYERS})` : undefined}
          >
            {p.headshot_url ? (
              <img src={p.headshot_url} alt="" className="player-headshot" loading="lazy" />
            ) : (
              <div className="player-headshot placeholder" />
            )}
            <span className="player-name">{p.player_name}</span>
            <span className="player-team">{p.team}</span>
          </button>
        );
      })}
    </div>
  );
}
