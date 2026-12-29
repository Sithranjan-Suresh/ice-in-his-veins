"""End-to-end pipeline entry point.

    python pipeline/run_pipeline.py [--refresh]

Runs: ingestion -> leverage scoring -> binning -> curation check ->
raw metrics -> empirical-Bayes shrinkage -> insights -> JSON export ->
schema validation. `--refresh` re-downloads play-by-play and headshots and
replaces the committed Parquet snapshot (needs requirements-refresh.txt).
"""
import sys

from ingest import load_dropbacks
from leverage import add_leverage
from binning import compute_bin_edges, assign_bins
from curation import CURATED_QBS, validate_curated
from metrics import player_bin_metrics, league_bin_metrics
from shrinkage import estimate_prior_strength, apply_shrinkage
from export import export_all
from validate import validate_all


def main() -> None:
    force_refresh = "--refresh" in sys.argv

    print("[1/6] ingesting play-by-play...")
    df = load_dropbacks(force_refresh=force_refresh)
    print(f"      {len(df)} dropbacks")

    print("[2/6] leverage scores + league-wide quantile bins...")
    df = add_leverage(df)
    edges = compute_bin_edges(df["leverage"])
    df = assign_bins(df, edges)

    print("[3/6] curated QB eligibility check...")
    validate_curated(df)

    print("[4/6] raw metrics + empirical-Bayes shrinkage...")
    league = league_bin_metrics(df)
    players = player_bin_metrics(df, list(CURATED_QBS))
    shrunk = apply_shrinkage(
        players,
        league,
        estimate_prior_strength(df, "epa", league, "epa_var"),
        estimate_prior_strength(df, "cpoe", league, "cpoe_var"),
    )

    print("[5/6] exporting JSON...")
    export_all(df, edges, league, shrunk, CURATED_QBS, refresh_headshots=force_refresh)

    print("[6/6] validating output schema...")
    validate_all()
    print("pipeline complete.")


if __name__ == "__main__":
    main()
