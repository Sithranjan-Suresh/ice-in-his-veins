"""Stage 4 — Raw per-player-per-bin metrics.

EPA/play and CPOE means per (player, bin). CPOE-null plays (sacks, scrambles,
throwaways — no chartable pass attempt) are excluded from CPOE aggregates only;
they still count toward EPA and its sample size, so each bin carries separate
n for the two metrics.
"""
import pandas as pd


def player_bin_metrics(df_binned: pd.DataFrame, player_ids: list[str]) -> pd.DataFrame:
    """Long frame: one row per (player_id, bin_index) with raw means and n."""
    sub = df_binned[df_binned["id"].isin(player_ids)]
    g = sub.groupby(["id", "bin_index"])
    out = g.agg(
        n_plays=("epa", "size"),
        epa_raw=("epa", "mean"),
        epa_var=("epa", "var"),
        n_cpoe=("cpoe", "count"),
        cpoe_raw=("cpoe", "mean"),
        cpoe_var=("cpoe", "var"),
    ).reset_index()
    return out.rename(columns={"id": "player_id"})


def league_bin_metrics(df_binned: pd.DataFrame) -> pd.DataFrame:
    """League-wide per-bin means/variances across ALL qualifying dropbacks."""
    g = df_binned.groupby("bin_index")
    return g.agg(
        n_plays=("epa", "size"),
        epa_mean=("epa", "mean"),
        epa_var=("epa", "var"),
        n_cpoe=("cpoe", "count"),
        cpoe_mean=("cpoe", "mean"),
        cpoe_var=("cpoe", "var"),
    ).reset_index()


if __name__ == "__main__":
    from ingest import load_dropbacks
    from leverage import add_leverage
    from binning import compute_bin_edges, assign_bins
    from curation import CURATED_QBS

    df = add_leverage(load_dropbacks())
    df = assign_bins(df, compute_bin_edges(df["leverage"]))

    league = league_bin_metrics(df)
    print("league per-bin means:")
    print(league.round(4).to_string(index=False))

    players = player_bin_metrics(df, list(CURATED_QBS))
    print("\nsample — Mahomes and C.Williams:")
    show = players[players["player_id"].isin(["00-0033873", "00-0039918"])]
    print(show.round(4).to_string(index=False))
