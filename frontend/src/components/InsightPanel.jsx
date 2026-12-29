import { METRICS, PLAYER_COLORS } from "../lib/format";
import "./InsightPanel.css";

// One rule-based sentence per selected player, written by the pipeline
// (pipeline/insights.py). It only gives advice when the 95% interval on the
// shift excludes zero.
export default function InsightPanel({ players }) {
  if (players.length === 0) return null;

  return (
    <div className="insights">
      <h3 className="panel-title">What a coach could take from this</h3>
      {players.map((p, idx) => {
        const insight = p.actionable_insight;
        const fmt = METRICS[insight.metric].format;
        const ci = insight.metric_delta_ci;
        return (
          <div
            key={p.player_id}
            className="insight-card"
            style={{ "--player-color": PLAYER_COLORS[idx] }}
          >
            <span className="insight-tag">
              {!insight.clear ? "no clear shift" : insight.metric_delta < 0 ? "attack" : "respect"}
            </span>
            <p>{insight.sentence}</p>
            {ci && (
              <p className="insight-ci mono">
                95% CI on the shift [{fmt(ci[0])}, {fmt(ci[1])}]
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
