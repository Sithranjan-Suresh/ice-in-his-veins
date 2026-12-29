"""Stage 8 — Output validation.

Checks every exported JSON file against the schema in engineering_spec.md
before the pipeline is considered done: required keys, types, 5 bins per
player, CI ordering, and that insight sentences carry real numbers.
"""
import json
import math
from pathlib import Path

DATA_DIR = Path(__file__).parent.parent / "data"

BIN_KEYS = {
    "bin_index": int,
    "leverage_range": list,
    "n_plays": int,
    "n_cpoe_plays": int,
    "epa_per_play_raw": float,
    "epa_per_play_shrunk": float,
    "cpoe_raw": float,
    "cpoe_shrunk": float,
    "confidence_interval_epa": list,
    "confidence_interval_epa_raw": list,
    "confidence_interval_cpoe": list,
    "confidence_interval_cpoe_raw": list,
    "shrink_weight_epa": float,
    "shrink_weight_cpoe": float,
    "league_avg_epa": float,
    "league_avg_cpoe": float,
}

PLAYER_KEYS = {
    "player_id": str,
    "player_name": str,
    "team": str,
    "season_scope": str,
    "total_plays": int,
    "baseline_epa": float,
    "baseline_cpoe": float,
    "bins": list,
    "actionable_insight": dict,
}


def _check(cond: bool, msg: str) -> None:
    if not cond:
        raise AssertionError(msg)


def _check_interval(ci, label: str) -> None:
    _check(len(ci) == 2 and ci[0] <= ci[1], f"{label}: bad interval {ci}")
    _check(all(math.isfinite(v) for v in ci), f"{label}: non-finite bound {ci}")


def validate_player_file(path: Path) -> None:
    d = json.loads(path.read_text())
    for key, typ in PLAYER_KEYS.items():
        _check(key in d, f"{path.name}: missing {key}")
        _check(isinstance(d[key], typ), f"{path.name}: {key} wrong type")
    _check(len(d["bins"]) == 5, f"{path.name}: expected 5 bins, got {len(d['bins'])}")

    for i, b in enumerate(d["bins"], start=1):
        for key, typ in BIN_KEYS.items():
            _check(key in b, f"{path.name} bin{i}: missing {key}")
        _check(b["bin_index"] == i, f"{path.name}: bins out of order at {i}")
        _check(b["n_plays"] > 0 and b["n_cpoe_plays"] > 0, f"{path.name} bin{i}: empty bin")
        _check(b["n_cpoe_plays"] <= b["n_plays"], f"{path.name} bin{i}: CPOE n exceeds EPA n")
        _check(0 <= b["shrink_weight_epa"] <= 1, f"{path.name} bin{i}: bad shrink weight")
        for ci_key in ("confidence_interval_epa", "confidence_interval_epa_raw",
                       "confidence_interval_cpoe", "confidence_interval_cpoe_raw"):
            _check_interval(b[ci_key], f"{path.name} bin{i} {ci_key}")
        # shrunk band must be no wider than raw band (posterior tightens)
        raw_w = b["confidence_interval_epa_raw"][1] - b["confidence_interval_epa_raw"][0]
        shr_w = b["confidence_interval_epa"][1] - b["confidence_interval_epa"][0]
        _check(shr_w <= raw_w + 1e-9, f"{path.name} bin{i}: shrunk band wider than raw")

    ins = d["actionable_insight"]
    for key in ("sentence", "trigger_bin_index", "metric", "metric_delta", "metric_delta_ci", "clear"):
        _check(key in ins, f"{path.name}: insight missing {key}")
    _check(any(ch.isdigit() for ch in ins["sentence"]),
           f"{path.name}: insight sentence has no real number")
    _check(ins["trigger_bin_index"] in (4, 5), f"{path.name}: bad trigger bin")
    _check_interval(ins["metric_delta_ci"], f"{path.name}: insight CI")
    lo, hi = ins["metric_delta_ci"]
    _check(ins["clear"] == (lo > 0 or hi < 0), f"{path.name}: insight 'clear' disagrees with its CI")


def validate_all() -> None:
    player_files = sorted((DATA_DIR / "players").glob("*.json"))
    _check(len(player_files) >= 5, f"expected >=5 player files, got {len(player_files)}")
    for path in player_files:
        validate_player_file(path)

    league = json.loads((DATA_DIR / "league_avg.json").read_text())
    _check(len(league["bins"]) == 5, "league_avg: expected 5 bins")

    index = json.loads((DATA_DIR / "players_index.json").read_text())
    _check(len(index) == len(player_files), "players_index length mismatch")
    for entry in index:
        for key in ("player_id", "player_name", "team", "headshot_url"):
            _check(key in entry, f"players_index: missing {key}")

    headline = json.loads((DATA_DIR / "headline.json").read_text())
    for key in ("sentence", "caveat", "riser", "faller"):
        _check(key in headline, f"headline: missing {key}")
    for side in ("riser", "faller"):
        _check_interval(headline[side]["epa_delta_ci"], f"headline {side} CI")

    proof = json.loads((DATA_DIR / "shrinkage_proof.json").read_text())
    for key in ("entries", "raw_spread", "shrunk_spread", "overstatement_ratio", "sentence"):
        _check(key in proof, f"shrinkage_proof: missing {key}")
    _check(len(proof["entries"]) == len(player_files), "shrinkage_proof: entry count mismatch")
    _check(proof["shrunk_spread"] <= proof["raw_spread"] + 1e-9,
           "shrinkage_proof: shrunk spread wider than raw — shrinkage should compress, not expand")

    print(f"validation OK: {len(player_files)} player files, league_avg, index, headline, shrinkage_proof")


if __name__ == "__main__":
    validate_all()
