"""Backtest: do the shrunk averages predict the next season better than the raw ones?

    python pipeline/backtest.py

For each split, tiers, league averages and prior strength come from the training
seasons only. Every quarterback with at least MIN_BIN_PLAYS plays in a tier, in
both the training and the test seasons, counts as one prediction. The score is
the mean squared error against the test-season average, weighted by test plays.
"""
import numpy as np

from binning import assign_bins, compute_bin_edges
from curation import MIN_BIN_PLAYS
from ingest import load_dropbacks
from leverage import add_leverage
from metrics import league_bin_metrics, player_bin_metrics
from shrinkage import apply_shrinkage, estimate_prior_strength

SPLITS = [([2023], [2024]), ([2023, 2024], [2025])]


def backtest(df, train_seasons, test_seasons, min_plays=MIN_BIN_PLAYS):
    """{metric: {"n", "mse_raw", "mse_shrunk", "mse_league"}} for one split."""
    train = df[df["season"].isin(train_seasons)]
    edges = compute_bin_edges(train["leverage"])
    train = assign_bins(train, edges)
    test = assign_bins(df[df["season"].isin(test_seasons)], edges)

    league = league_bin_metrics(train)
    shrunk = apply_shrinkage(
        player_bin_metrics(train, train["id"].unique().tolist()),
        league,
        estimate_prior_strength(train, "epa", league, "epa_var"),
        estimate_prior_strength(train, "cpoe", league, "cpoe_var"),
    )
    actual = player_bin_metrics(test, test["id"].unique().tolist())
    pairs = shrunk.merge(actual, on=["player_id", "bin_index"], suffixes=("", "_test"))

    results = {}
    for metric, n_col in (("epa", "n_plays"), ("cpoe", "n_cpoe")):
        rows = pairs[(pairs[n_col] >= min_plays) & (pairs[f"{n_col}_test"] >= min_plays)]
        truth, weight = rows[f"{metric}_raw_test"], rows[f"{n_col}_test"]

        def mse(guess):
            return float(np.average((guess - truth) ** 2, weights=weight))

        results[metric] = {
            "n": len(rows),
            "quarterbacks": rows["player_id"].nunique(),
            "mse_raw": mse(rows[f"{metric}_raw"]),
            "mse_shrunk": mse(rows[f"{metric}_shrunk"]),
            "mse_league": mse(rows[f"league_{metric}"]),
        }
    return results


def main() -> None:
    df = add_leverage(load_dropbacks())
    for train_seasons, test_seasons in SPLITS:
        print(f"train {train_seasons}, test {test_seasons}")
        for metric, r in backtest(df, train_seasons, test_seasons).items():
            cut = 1 - r["mse_shrunk"] / r["mse_raw"]
            print(f"  {metric:<4} {r['n']} predictions, {r['quarterbacks']} quarterbacks: "
                  f"MSE raw {r['mse_raw']:.4f}, shrunk {r['mse_shrunk']:.4f} "
                  f"({cut:.0%} lower), league average {r['mse_league']:.4f}")


if __name__ == "__main__":
    main()
