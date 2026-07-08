"""Stage 1 — Ingestion.

Pulls nflverse play-by-play for the season scope, filters to QB dropbacks
(pass attempts, sacks, scrambles) with valid EPA, and caches the slimmed
result as Parquet so downstream stages re-run fast without re-downloading.
"""
from pathlib import Path

import nfl_data_py as nfl
import pandas as pd

SEASONS = [2023, 2024, 2025]

CACHE_DIR = Path(__file__).parent / "cache"
DROPBACKS_PARQUET = CACHE_DIR / "dropbacks.parquet"

# Columns kept for downstream stages. `id`/`name` are nflfastR's unified
# QB identifiers on dropbacks (passer on passes/sacks, rusher on scrambles).
COLUMNS = [
    "game_id",
    "play_id",
    "season",
    "week",
    "posteam",
    "defteam",
    "id",
    "name",
    "qb_dropback",
    "pass",
    "epa",
    "cpoe",
    "wp",
    "score_differential",
    "game_seconds_remaining",
    "qtr",
    "down",
    "ydstogo",
]


def load_dropbacks(seasons=SEASONS, force_refresh: bool = False) -> pd.DataFrame:
    """Return QB dropback plays with valid EPA for the given seasons."""
    if DROPBACKS_PARQUET.exists() and not force_refresh:
        return pd.read_parquet(DROPBACKS_PARQUET)

    pbp = nfl.import_pbp_data(seasons, downcast=True, cache=False)

    dropbacks = pbp[
        (pbp["qb_dropback"] == 1)
        & pbp["epa"].notna()
        & pbp["id"].notna()
        & pbp["wp"].notna()
        & pbp["down"].notna()
    ][COLUMNS].reset_index(drop=True)

    CACHE_DIR.mkdir(exist_ok=True)
    dropbacks.to_parquet(DROPBACKS_PARQUET, index=False)
    return dropbacks


if __name__ == "__main__":
    df = load_dropbacks()
    print(f"dropbacks: {len(df)} plays across seasons {sorted(df['season'].unique())}")
    print(f"unique QBs (by id): {df['id'].nunique()}")
    print(f"CPOE coverage: {df['cpoe'].notna().mean():.1%} of dropbacks")
