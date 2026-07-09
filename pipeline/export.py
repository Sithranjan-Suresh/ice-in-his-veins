"""Stage 7 — Static JSON export to /data.

Writes:
  data/players/{player_id}.json  — full Pressure Fingerprint per curated QB
  data/league_avg.json           — league-wide per-bin baseline
  data/players_index.json        — lightweight selector list with headshots
"""
import json
from pathlib import Path

import nfl_data_py as nfl
import pandas as pd

from ingest import SEASONS
from insights import BASELINE_BIN, generate_insight

DATA_DIR = Path(__file__).parent.parent / "data"
Z = 1.96

SEASON_SCOPE = f"{min(SEASONS)}-{max(SEASONS)}"


def _ci(row, metric: str, kind: str) -> list[float]:
    est = row[f"{metric}_{kind}"]
    se = row[f"{metric}_se_{kind}"]
    return [round(float(est - Z * se), 4), round(float(est + Z * se), 4)]


def _bin_payload(row, edges: list[float], league_by_bin: pd.DataFrame) -> dict:
    b = int(row["bin_index"])
    league_row = league_by_bin.loc[b]
    return {
        "bin_index": b,
        "leverage_range": [round(edges[b - 1], 3), round(edges[b], 3)],
        "n_plays": int(row["n_plays"]),
        "n_cpoe_plays": int(row["n_cpoe"]),
        "epa_per_play_raw": round(float(row["epa_raw"]), 4),
        "epa_per_play_shrunk": round(float(row["epa_shrunk"]), 4),
        "cpoe_raw": round(float(row["cpoe_raw"]), 4),
        "cpoe_shrunk": round(float(row["cpoe_shrunk"]), 4),
        "confidence_interval_epa": _ci(row, "epa", "shrunk"),
        "confidence_interval_epa_raw": _ci(row, "epa", "raw"),
        "confidence_interval_cpoe": _ci(row, "cpoe", "shrunk"),
        "confidence_interval_cpoe_raw": _ci(row, "cpoe", "raw"),
        "shrink_weight_epa": round(float(row["epa_shrink_weight"]), 4),
        "shrink_weight_cpoe": round(float(row["cpoe_shrink_weight"]), 4),
        "league_avg_epa": round(float(league_row["epa_mean"]), 4),
        "league_avg_cpoe": round(float(league_row["cpoe_mean"]), 4),
    }


def _headshots(player_ids: list[str]) -> dict[str, str]:
    rosters = nfl.import_seasonal_rosters([max(SEASONS)])
    sub = rosters[rosters["player_id"].isin(player_ids)]
    return dict(zip(sub["player_id"], sub["headshot_url"].fillna("")))


def export_all(df_binned, edges, league, shrunk, curated: dict[str, str]) -> None:
    players_dir = DATA_DIR / "players"
    players_dir.mkdir(parents=True, exist_ok=True)
    league_by_bin = league.set_index("bin_index")
    headshots = _headshots(list(curated))

    # league baseline
    league_payload = {
        "season_scope": SEASON_SCOPE,
        "n_qualifying_dropbacks": int(league["n_plays"].sum()),
        "bins": [
            {
                "bin_index": int(b),
                "leverage_range": [round(edges[b - 1], 3), round(edges[b], 3)],
                "n_plays": int(row["n_plays"]),
                "epa_per_play": round(float(row["epa_mean"]), 4),
                "cpoe": round(float(row["cpoe_mean"]), 4),
            }
            for b, row in league_by_bin.iterrows()
        ],
    }
    (DATA_DIR / "league_avg.json").write_text(json.dumps(league_payload, indent=2))

    # per-player files + index
    index = []
    for pid, pname in curated.items():
        rows = shrunk[shrunk["player_id"] == pid].sort_values("bin_index")
        base = rows[rows["bin_index"] == BASELINE_BIN].iloc[0]
        player_plays = df_binned[df_binned["id"] == pid].sort_values(["season", "week"])
        team = player_plays["posteam"].iloc[-1]
        seasons = player_plays["season"]
        player_scope = f"{seasons.min()}-{seasons.max()}"
        payload = {
            "player_id": pid,
            "player_name": pname,
            "team": team,
            "season_scope": player_scope,
            "total_plays": int(rows["n_plays"].sum()),
            "baseline_epa": round(float(base["epa_shrunk"]), 4),
            "baseline_cpoe": round(float(base["cpoe_shrunk"]), 4),
            "bins": [_bin_payload(row, edges, league_by_bin) for _, row in rows.iterrows()],
            "actionable_insight": generate_insight(
                rows, pname, float(base["epa_shrunk"]), float(base["cpoe_shrunk"])
            ),
        }
        (players_dir / f"{pid}.json").write_text(json.dumps(payload, indent=2))
        index.append(
            {
                "player_id": pid,
                "player_name": pname,
                "team": team,
                "headshot_url": headshots.get(pid, ""),
            }
        )

    (DATA_DIR / "players_index.json").write_text(json.dumps(index, indent=2))
    _export_headline(shrunk, curated)
    _export_shrinkage_proof(shrunk, curated)
    print(f"exported {len(index)} players + league_avg + headline + index to {DATA_DIR}")


def _export_shrinkage_proof(shrunk: pd.DataFrame, curated: dict[str, str]) -> None:
    """The empirical case for shrinkage: at the coldest bin (5, the smallest
    samples), how much does honest correction compress the apparent spread
    between QBs versus the raw, naive numbers a traditional "clutch" stat
    would report? This is the old-stat-vs-new-metric proof, computed from
    the same numbers already shown in the app — not a separate claim.
    """
    rows = shrunk[shrunk["bin_index"] == 5]
    entries = [
        {
            "player_id": pid,
            "player_name": pname,
            "cpoe_raw": round(float(rows[rows["player_id"] == pid]["cpoe_raw"].iloc[0]), 4),
            "cpoe_shrunk": round(float(rows[rows["player_id"] == pid]["cpoe_shrunk"].iloc[0]), 4),
        }
        for pid, pname in curated.items()
    ]
    raw_vals = [e["cpoe_raw"] for e in entries]
    shrunk_vals = [e["cpoe_shrunk"] for e in entries]
    raw_spread = max(raw_vals) - min(raw_vals)
    shrunk_spread = max(shrunk_vals) - min(shrunk_vals)
    overstatement = round(raw_spread / shrunk_spread, 2) if shrunk_spread else None

    payload = {
        "bin_index": 5,
        "metric": "cpoe",
        "entries": sorted(entries, key=lambda e: -e["cpoe_raw"]),
        "raw_spread": round(raw_spread, 4),
        "shrunk_spread": round(shrunk_spread, 4),
        "overstatement_ratio": overstatement,
        "sentence": (
            f"At the coldest leverage tier, the naive numbers a traditional "
            f"“clutch” stat would report span {raw_spread:.1f} points of CPOE "
            f"between the best and worst QB in this list. Once each number is "
            f"honestly corrected for its own sample size, that spread shrinks to "
            f"{shrunk_spread:.1f} points — the raw stat overstates real separation "
            f"by about {overstatement:.1f}×."
        ),
    }
    (DATA_DIR / "shrinkage_proof.json").write_text(json.dumps(payload, indent=2))


def _export_headline(shrunk: pd.DataFrame, curated: dict[str, str]) -> None:
    """Hero headline: the biggest high-leverage EPA riser vs. the biggest faller.

    Rule-based, not authored: for each curated QB take the shrunk EPA delta vs.
    their own median-leverage baseline in the top two leverage bins; the
    headline pairs the max positive delta with the max negative delta.
    """
    from insights import BASELINE_BIN, HIGH_LEVERAGE_BINS

    deltas = []
    for pid, pname in curated.items():
        rows = shrunk[shrunk["player_id"] == pid]
        baseline = float(rows[rows["bin_index"] == BASELINE_BIN]["epa_shrunk"].iloc[0])
        for b in HIGH_LEVERAGE_BINS:
            row = rows[rows["bin_index"] == b].iloc[0]
            deltas.append(
                {
                    "player_id": pid,
                    "player_name": pname,
                    "bin_index": b,
                    "epa_delta": round(float(row["epa_shrunk"]) - baseline, 4),
                }
            )
    riser = max(deltas, key=lambda d: d["epa_delta"])
    faller = min(deltas, key=lambda d: d["epa_delta"])
    sentence = (
        f"When the game is on the line, {riser['player_name']} gains "
        f"+{riser['epa_delta']:.2f} EPA per play over his usual self — "
        f"while {faller['player_name']} loses {abs(faller['epa_delta']):.2f}. "
        f"Clutch isn't a vibe. It's a fingerprint."
    )
    payload = {"sentence": sentence, "riser": riser, "faller": faller}
    (DATA_DIR / "headline.json").write_text(json.dumps(payload, indent=2))


if __name__ == "__main__":
    from ingest import load_dropbacks
    from leverage import add_leverage
    from binning import compute_bin_edges, assign_bins
    from curation import CURATED_QBS, validate_curated
    from metrics import player_bin_metrics, league_bin_metrics
    from shrinkage import estimate_prior_strength, apply_shrinkage

    df = add_leverage(load_dropbacks())
    edges = compute_bin_edges(df["leverage"])
    df = assign_bins(df, edges)
    validate_curated(df)
    league = league_bin_metrics(df)
    players = player_bin_metrics(df, list(CURATED_QBS))
    shrunk = apply_shrinkage(
        players,
        league,
        estimate_prior_strength(df, "epa", league, "epa_var"),
        estimate_prior_strength(df, "cpoe", league, "cpoe_var"),
    )
    export_all(df, edges, league, shrunk, CURATED_QBS)
