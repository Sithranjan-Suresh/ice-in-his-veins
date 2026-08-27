"""Stage 4 — Raw per-player-per-bin metrics.

EPA/play and CPOE means per (player, bin). CPOE-null plays (sacks, scrambles,
throwaways — no chartable pass attempt) are excluded from CPOE aggregates only;
they still count toward EPA and its sample size, so each bin carries separate
n for the two metrics.

Aggregation runs as SQL over the binned DataFrame via DuckDB (`var_samp`
matches pandas' default ddof=1 sample variance), rather than pandas groupby.
"""
import duckdb
import pandas as pd


def player_bin_metrics(df_binned: pd.DataFrame, player_ids: list[str]) -> pd.DataFrame:
    """Long frame: one row per (player_id, bin_index) with raw means and n."""
    out = duckdb.execute(
        """
        SELECT
            id AS player_id,
            bin_index,
            count(epa) AS n_plays,
            avg(epa) AS epa_raw,
            var_samp(epa) AS epa_var,
            count(cpoe) AS n_cpoe,
            avg(cpoe) AS cpoe_raw,
            var_samp(cpoe) AS cpoe_var
        FROM df_binned
        WHERE id IN (SELECT unnest(?))
        GROUP BY id, bin_index
        ORDER BY id, bin_index
        """,
        [player_ids],
    ).df()
    return out


def league_bin_metrics(df_binned: pd.DataFrame) -> pd.DataFrame:
    """League-wide per-bin means/variances across ALL qualifying dropbacks."""
    return duckdb.sql(
        """
        SELECT
            bin_index,
            count(epa) AS n_plays,
            avg(epa) AS epa_mean,
            var_samp(epa) AS epa_var,
            count(cpoe) AS n_cpoe,
            avg(cpoe) AS cpoe_mean,
            var_samp(cpoe) AS cpoe_var
        FROM df_binned
        GROUP BY bin_index
        ORDER BY bin_index
        """
    ).df()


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
