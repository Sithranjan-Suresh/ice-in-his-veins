"""Stage 6 — Baselines and actionable insight sentences.

Baseline: the player's own performance at median leverage — the shrunk EPA/play
and CPOE in bin 3 (the middle league-wide leverage quintile). Every curve is
read relative to "this player's typical mid-leverage self."

Insight rule (the same for every player): in the high-leverage bins (4 and 5),
compute the shrunk delta vs. baseline for both metrics and pick the
(metric, bin) whose delta is largest relative to its standard error.

The delta is a difference between two estimates, so its standard error includes
both of them: sqrt(se_bin^2 + se_baseline^2). If the 95% interval includes zero,
the sentence says so and gives no advice.
"""
import math

import pandas as pd

BASELINE_BIN = 3
HIGH_LEVERAGE_BINS = [4, 5]
Z = 1.96

METRIC_LABEL = {"epa": "EPA per play", "cpoe": "completion percentage over expected"}
METRIC_UNIT = {"epa": "points", "cpoe": "percentage points"}


def baseline_delta(player_rows: pd.DataFrame, metric: str, bin_index: int) -> tuple[float, float]:
    """Shrunk change vs. the player's own baseline bin, and its standard error.

    The two bins hold different plays, so their errors are independent and the
    variances add.
    """
    rows = player_rows.set_index("bin_index")
    row, base = rows.loc[bin_index], rows.loc[BASELINE_BIN]
    delta = float(row[f"{metric}_shrunk"] - base[f"{metric}_shrunk"])
    se = math.hypot(row[f"{metric}_se_shrunk"], base[f"{metric}_se_shrunk"])
    return delta, se


def delta_ci(delta: float, se: float) -> list[float]:
    return [round(delta - Z * se, 4), round(delta + Z * se, 4)]


def excludes_zero(ci: list[float]) -> bool:
    return ci[0] > 0 or ci[1] < 0


def generate_insight(player_rows: pd.DataFrame, player_name: str) -> dict:
    """Pick the strongest high-leverage shift and phrase it for a coach."""
    candidates = []
    for b in HIGH_LEVERAGE_BINS:
        for metric in ("epa", "cpoe"):
            delta, se = baseline_delta(player_rows, metric, b)
            candidates.append({"metric": metric, "bin_index": b, "delta": delta, "se": se})
    best = max(candidates, key=lambda c: abs(c["delta"]) / c["se"])

    metric, b, delta = best["metric"], best["bin_index"], best["delta"]
    ci = delta_ci(delta, best["se"])
    clear = excludes_zero(ci)
    amount = f"{abs(delta):.{1 if metric == 'cpoe' else 2}f} {METRIC_UNIT[metric]}"
    verb, side = ("drops", "below") if delta < 0 else ("rises", "above")

    shift = (
        f"In leverage tier {b} of 5, {player_name}'s {METRIC_LABEL[metric]} "
        f"{verb} {amount} {side} his tier 3 baseline."
    )
    if not clear:
        advice = "The 95% interval includes zero, so this could be noise. Don't change a game plan over it."
    elif delta < 0:
        advice = "The 95% interval excludes zero, so extra pressure is worth trying there."
    else:
        advice = "The 95% interval excludes zero, so don't count on him slipping there."

    return {
        "sentence": f"{shift} {advice}",
        "trigger_bin_index": b,
        "metric": metric,
        "metric_delta": round(delta, 4),
        "metric_delta_ci": ci,
        "clear": clear,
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

    for pid, name in CURATED_QBS.items():
        ins = generate_insight(shrunk[shrunk["player_id"] == pid], name)
        print(f"{name}: {ins['sentence']}  {ins['metric_delta_ci']}")
