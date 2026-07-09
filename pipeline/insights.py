"""Stage 6 — Baselines and actionable insight sentences.

Baseline: the player's own performance at median leverage — the shrunk EPA/play
and CPOE in bin 3 (the middle league-wide leverage quintile). Every curve is
read relative to "this player's typical mid-leverage self."

Insight rule (identical for every player — nothing is authored per player):
among the high-leverage bins (4 and 5), compute the shrunk delta vs. baseline
for both metrics; select the (metric, bin) whose delta is largest relative to
its standard error, i.e. the most statistically reliable shift. The sentence
template is filled from that bin's real numbers and the direction of the shift.
"""
import pandas as pd

BASELINE_BIN = 3
HIGH_LEVERAGE_BINS = [4, 5]
Z = 1.96

METRIC_LABEL = {"epa": "EPA per play", "cpoe": "completion percentage over expected"}
METRIC_UNIT = {"epa": "points", "cpoe": "percentage points"}


def player_baselines(shrunk: pd.DataFrame) -> pd.DataFrame:
    """One row per player: baseline_epa / baseline_cpoe from the median-leverage bin."""
    base = shrunk[shrunk["bin_index"] == BASELINE_BIN][
        ["player_id", "epa_shrunk", "cpoe_shrunk"]
    ].rename(columns={"epa_shrunk": "baseline_epa", "cpoe_shrunk": "baseline_cpoe"})
    return base.reset_index(drop=True)


def generate_insight(player_rows: pd.DataFrame, player_name: str, baseline_epa: float, baseline_cpoe: float) -> dict:
    """Pick the most reliable high-leverage shift and phrase it for a coach."""
    candidates = []
    baselines = {"epa": baseline_epa, "cpoe": baseline_cpoe}
    for _, row in player_rows[player_rows["bin_index"].isin(HIGH_LEVERAGE_BINS)].iterrows():
        for metric in ("epa", "cpoe"):
            delta = row[f"{metric}_shrunk"] - baselines[metric]
            se = row[f"{metric}_se_shrunk"]
            candidates.append(
                {
                    "metric": metric,
                    "bin_index": int(row["bin_index"]),
                    "delta": float(delta),
                    "se": float(se),
                    "reliability": abs(delta) / se,
                }
            )
    best = max(candidates, key=lambda c: c["reliability"])

    metric, b, delta, se = best["metric"], best["bin_index"], best["delta"], best["se"]
    unit = METRIC_UNIT[metric]
    magnitude = abs(delta)
    amount = f"{magnitude:.1f} {unit}" if metric == "cpoe" else f"{magnitude:.2f} {unit}"

    if delta < 0:
        sentence = (
            f"Dial up the pressure late: in leverage tier {b} of 5, "
            f"{player_name}'s {METRIC_LABEL[metric]} falls {amount} "
            f"below his own mid-leverage baseline."
        )
    else:
        sentence = (
            f"Don't bet on {player_name} blinking: in leverage tier {b} of 5, "
            f"his {METRIC_LABEL[metric]} rises {amount} "
            f"above his own mid-leverage baseline."
        )

    # the coaching tip carries its own uncertainty — a 95% CI on the delta
    # that drove it, not just the delta itself
    ci = [round(delta - Z * se, 4), round(delta + Z * se, 4)]

    return {
        "sentence": sentence,
        "trigger_bin_index": b,
        "metric": metric,
        "metric_delta": round(delta, 4),
        "metric_delta_ci": ci,
    }


if __name__ == "__main__":
    from ingest import load_dropbacks
    from leverage import add_leverage
    from binning import compute_bin_edges, assign_bins
    from curation import CURATED_QBS
    from metrics import player_bin_metrics, league_bin_metrics
    from shrinkage import estimate_prior_strength, apply_shrinkage

    df = add_leverage(load_dropbacks())
    df = assign_bins(df, compute_bin_edges(df["leverage"]))
    league = league_bin_metrics(df)
    players = player_bin_metrics(df, list(CURATED_QBS))
    shrunk = apply_shrinkage(
        players,
        league,
        estimate_prior_strength(df, "epa", league, "epa_var"),
        estimate_prior_strength(df, "cpoe", league, "cpoe_var"),
    )
    baselines = player_baselines(shrunk).set_index("player_id")

    for pid, name in CURATED_QBS.items():
        rows = shrunk[shrunk["player_id"] == pid]
        b = baselines.loc[pid]
        ins = generate_insight(rows, name, b["baseline_epa"], b["baseline_cpoe"])
        print(f"{name}: {ins['sentence']}  (delta={ins['metric_delta']})")
