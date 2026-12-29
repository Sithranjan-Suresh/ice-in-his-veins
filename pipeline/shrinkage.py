"""Stage 5: Empirical-Bayes shrinkage and confidence intervals.

Normal-normal empirical Bayes, per metric per bin:

    shrunk = w * raw + (1 - w) * league_bin_mean,   w = n / (n + k)

where the prior strength k = sigma2 / tau2 is estimated from the data itself:
sigma2 is the league-wide within-bin play-to-play variance, and tau2 (the true
between-QB spread of bin means) comes from a method-of-moments estimate over
all QBs with enough plays in that bin. Low-sample bins pull hard toward league
average; high-sample bins stay close to raw. No hand-tuned constants.

Confidence intervals are ±1.96 standard errors:
    raw    se = sqrt(sigma2 / n)
    shrunk se = sqrt(sigma2 / (n + k))   (posterior sd, so bands tighten with shrinkage)
"""
import numpy as np
import pandas as pd

MIN_PLAYS_FOR_PRIOR = 50  # QB-bins with at least this many plays inform tau2
Z = 1.96


def estimate_prior_strength(
    df_binned: pd.DataFrame, value_col: str, league: pd.DataFrame, league_var_col: str
) -> pd.Series:
    """Per-bin prior strength k = sigma2_bin / tau2, indexed by bin_index.

    tau2 (true between-QB spread of bin means) is estimated once per metric,
    pooled across all bins, because per-bin method-of-moments estimates are too noisy
    and can go non-positive in bins where QBs happen to cluster.
    """
    league_idx = league.set_index("bin_index")
    surpluses = []  # per QB-bin cell: (mean - grand_mean)^2 - sampling noise
    for b, league_row in league_idx.iterrows():
        sigma2 = league_row[league_var_col]
        cell = (
            df_binned[df_binned["bin_index"] == b]
            .groupby("id")[value_col]
            .agg(["mean", "count"])
        )
        cell = cell[cell["count"] >= MIN_PLAYS_FOR_PRIOR]
        centered_sq = (cell["mean"] - cell["mean"].mean()) ** 2
        noise = sigma2 / cell["count"]
        surpluses.append(centered_sq - noise)
    # method of moments, pooled: E[(mean - grand)^2] = tau2 + sigma2/n
    tau2 = max(pd.concat(surpluses).mean(), 1e-6)
    return pd.Series(
        {b: league_idx.loc[b, league_var_col] / tau2 for b in league_idx.index},
        name="k",
    )


def apply_shrinkage(players: pd.DataFrame, league: pd.DataFrame, k_epa: pd.Series, k_cpoe: pd.Series) -> pd.DataFrame:
    """Add shrunk estimates and raw/shrunk CIs to the player-bin frame."""
    out = players.merge(
        league[["bin_index", "epa_mean", "epa_var", "cpoe_mean", "cpoe_var"]].rename(
            columns={"epa_mean": "league_epa", "cpoe_mean": "league_cpoe",
                     "epa_var": "league_epa_var", "cpoe_var": "league_cpoe_var"}
        ),
        on="bin_index",
    )
    out["k_epa"] = out["bin_index"].map(k_epa)
    out["k_cpoe"] = out["bin_index"].map(k_cpoe)

    for metric, n_col, k_col, sigma_col in [
        ("epa", "n_plays", "k_epa", "league_epa_var"),
        ("cpoe", "n_cpoe", "k_cpoe", "league_cpoe_var"),
    ]:
        n = out[n_col]
        k = out[k_col]
        raw = out[f"{metric}_raw"]
        league_mean = out[f"league_{metric}"]
        sigma2 = out[sigma_col]

        w = n / (n + k)
        out[f"{metric}_shrunk"] = w * raw + (1 - w) * league_mean
        out[f"{metric}_se_raw"] = np.sqrt(sigma2 / n)
        out[f"{metric}_se_shrunk"] = np.sqrt(sigma2 / (n + k))
        out[f"{metric}_shrink_weight"] = w

    return out


if __name__ == "__main__":
    from ingest import load_dropbacks
    from leverage import add_leverage
    from binning import compute_bin_edges, assign_bins
    from curation import CURATED_QBS
    from metrics import player_bin_metrics, league_bin_metrics

    df = add_leverage(load_dropbacks())
    df = assign_bins(df, compute_bin_edges(df["leverage"]))
    league = league_bin_metrics(df)
    players = player_bin_metrics(df, list(CURATED_QBS))

    k_epa = estimate_prior_strength(df, "epa", league, "epa_var")
    k_cpoe = estimate_prior_strength(df, "cpoe", league, "cpoe_var")
    print("prior strength k (EPA):", k_epa.round(1).to_dict())
    print("prior strength k (CPOE):", k_cpoe.round(1).to_dict())

    shrunk = apply_shrinkage(players, league, k_epa, k_cpoe)
    cols = ["player_id", "bin_index", "n_plays", "epa_raw", "epa_shrunk",
            "epa_shrink_weight", "epa_se_raw", "epa_se_shrunk"]
    print("\nMahomes (high n) vs Burrow bin1 (low n), shrinkage behavior:")
    print(shrunk[shrunk["player_id"].isin(["00-0033873", "00-0036442"])][cols]
          .round(4).to_string(index=False))
