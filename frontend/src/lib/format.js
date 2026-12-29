// Shared display constants and formatters.

// Ice (holds under pressure) / Heat (melts under pressure) / Silver (neutral
// third comparison slot). These match the colors in the scroll sections.
export const PLAYER_COLORS = ["#67e8f9", "#ff5a1e", "#cbd5e1"];

export const MAX_COMPARED_PLAYERS = 3;

export const METRICS = {
  epa: {
    label: "EPA / play",
    longLabel: "Expected Points Added per play",
    format: (v) => (v == null ? "n/a" : v.toFixed(3)),
    delta: (v) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(2)} EPA/play`,
  },
  cpoe: {
    label: "CPOE",
    longLabel: "Completion % Over Expected",
    format: (v) => (v == null ? "n/a" : `${v.toFixed(1)}%`),
    delta: (v) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)} pts`,
  },
};

export const BIN_LABELS = [
  "1 · Garbage time",
  "2 · Low",
  "3 · Medium",
  "4 · High",
  "5 · Ice cold",
];

// Field names inside a bin object for a given metric + shrinkage mode.
export function binFields(metric, shrunk) {
  if (metric === "epa") {
    return {
      value: shrunk ? "epa_per_play_shrunk" : "epa_per_play_raw",
      ci: shrunk ? "confidence_interval_epa" : "confidence_interval_epa_raw",
      league: "league_avg_epa",
      n: "n_plays",
    };
  }
  return {
    value: shrunk ? "cpoe_shrunk" : "cpoe_raw",
    ci: shrunk ? "confidence_interval_cpoe" : "confidence_interval_cpoe_raw",
    league: "league_avg_cpoe",
    n: "n_cpoe_plays",
  };
}
