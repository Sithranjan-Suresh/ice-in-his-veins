# Ice in His Veins ❄️

> **When the game is on the line, Josh Allen gains +0.14 EPA per play over his usual self — while Caleb Williams loses 0.17. Clutch isn't a vibe. It's a fingerprint.**

*AQX Sports Analytics Data Bowl 2.0 submission.*

**Live demo:** [iceinhisveins.vercel.app](https://iceinhisveins.vercel.app)

![Ice in His Veins — full scroll demo](docs/demo.gif)

The site is a single continuous scroll film — a broadcast-framed hero, a leverage telemetry HUD that climbs as you scroll, then the full interactive dashboard below, closing on a QB-vs-QB duel and the methodology. Static screenshots: [hero](docs/screenshot-hero.png), [dashboard](docs/screenshot-dashboard.png).

## What this is

Sports media treats "clutch" as a vibe — highlight reels and counting stats with no denominator. Ice in His Veins reframes the question: not *"is this player clutch?"* but *"does this specific quarterback's performance rise, hold, or degrade as leverage increases — and where exactly is the inflection point?"*

The answer is a **Pressure Fingerprint**: a per-QB curve of EPA/play and CPOE across five leverage tiers, built on a formula-based leverage score, with the uncertainty **shown, not hidden** — every curve carries a 95% confidence band, and small-sample bins are honestly corrected toward league average.

## The methodology in 30 seconds

1. **Leverage score (0–10)** — every play is scored as the geometric mean of four dials, each between 0 and 1: how close the game is to a coin flip, how tight the score is, how little time remains, and how decisive the down-and-distance is. **No hand-picked weights.**

   ```
   leverage = 10 × (closeness × tightness × urgency × criticality)^(1/4)
   ```

2. **Five league-wide quintile bins** of that score, so every QB is measured against identical situations.

3. **Empirical-Bayes shrinkage** — a QB may have only ~150 plays in the coldest bin, and small samples lie. Each bin average is pulled toward the league average for that bin, with the pull inversely proportional to sample size. The prior strength is estimated from the data itself. Toggle it off in the app to see the raw, noisier numbers.

4. **Actionable output** — for every QB, a rule (identical for all players, nothing hand-authored) finds the most statistically reliable high-leverage shift and phrases it as a coaching decision: *"Dial up the pressure late: in leverage tier 4 of 5, Caleb Williams's EPA per play falls 0.17 points below his own mid-leverage baseline."* — with its own 95% CI shown alongside it, so the tip carries its own uncertainty, not just the headline number.

**The proof, not just the claim:** at the coldest leverage tier, the raw CPOE numbers a traditional "clutch" stat would report span **8.2 points** between the best and worst QB in this list. Once each number is honestly corrected for its own sample size, that spread shrinks to **4.0 points** — the naive stat overstates real separation by **~2.0×**. That's not asserted, it's computed from this app's own committed data (`data/shrinkage_proof.json`, reproducible via `pipeline/export.py`).

Full detail: [pipeline/README.md](pipeline/README.md).

## Data

nflverse public play-by-play, seasons 2023–2025, filtered to QB dropbacks with valid EPA: **63,555 plays, 188 QBs**, of which 9 marquee QBs are curated for the app — Mahomes, Burrow, Allen, Jackson, Prescott, Hurts, Stroud, C. Williams, and Drake Maye (eligibility: ≥800 dropbacks and ≥40 plays in every leverage bin).

## Limitations

- **Opponent strength isn't controlled for.** A QB's high-leverage numbers could partly reflect facing tougher defenses in close games, not just his own response to pressure. The leverage score adjusts for game state, not opponent quality — a natural next step, not yet built.
- **Small samples stay small samples.** Shrinkage pulls noisy bins toward the league average, it doesn't manufacture more data — the coldest bin for any one QB is still ~150–300 plays, and the confidence bands say so explicitly.

## Repository structure

- [`/pipeline`](pipeline) — Python pipeline, re-runnable end-to-end: `python pipeline/run_pipeline.py`. Its aggregation stage runs on SQL (DuckDB) — see below.
- [`/data`](data) — precomputed JSON (committed; the deployed app has zero backend dependency)
- [`/frontend`](frontend) — React SPA (`npm install && npm run dev`)

## SQL in the pipeline

The core aggregation stage — [`pipeline/metrics.py`](pipeline/metrics.py) — runs as SQL, via [DuckDB](https://duckdb.org), an embedded (serverless, in-process) analytical database. It replaced what used to be pandas `.groupby().agg()` calls.

Two `GROUP BY` queries do the work, both run directly against the binned play-by-play DataFrame in memory — no export/import step, no `.db` file, no server:

1. **`player_bin_metrics`** — for the 9 curated QBs, groups every dropback by `(player_id, bin_index)` and aggregates `epa` and `cpoe` into `count`, `avg`, and `var_samp` (sample variance). This produces the raw per-QB, per-leverage-tier means that later get empirical-Bayes shrunk.
2. **`league_bin_metrics`** — the identical aggregation across all 63,555 qualifying dropbacks, grouped only by `bin_index`. These league-wide bin means/variances are the shrinkage target and prior.

Example — the actual query behind `player_bin_metrics`:

```sql
SELECT
    id AS player_id,
    bin_index,
    count(epa)      AS n_plays,
    avg(epa)        AS epa_raw,
    var_samp(epa)   AS epa_var,
    count(cpoe)     AS n_cpoe,
    avg(cpoe)       AS cpoe_raw,
    var_samp(cpoe)  AS cpoe_var
FROM df_binned
WHERE id IN (SELECT unnest(?))   -- curated player_ids, parameterized
GROUP BY id, bin_index
ORDER BY id, bin_index
```

DuckDB's Python API scans the pandas `df_binned` variable in place (its "replacement scan") and hands the result back as a DataFrame, so everything downstream (`shrinkage.py`, `export.py`) is untouched. This is a deliberate, narrow use of SQL: it lives entirely inside the offline batch pipeline, has zero effect on the deployed app (still static JSON, no backend), and was verified by re-running the full pipeline plus `pytest pipeline/tests` — output matches the pandas-computed version to within the 4th decimal place (a floating-point artifact of DuckDB's variance algorithm differing from pandas', not a correctness change).

## Reproducibility

```bash
pip install -r pipeline/requirements.txt
python pipeline/run_pipeline.py        # raw nflverse data -> validated JSON in /data
cd frontend && npm install && npm run build
```

The pipeline validates its own output against the JSON schema and re-runs deterministically — regenerated output is byte-identical to what is committed.

## Testing

```bash
pytest pipeline/tests -v
```

Unit tests on the statistics themselves, not just output schema: leverage score bounds and known-anchor sanity checks, bin edge monotonicity, and the empirical-Bayes shrinkage properties the whole product depends on — larger samples shrink less, shrunk confidence intervals are never wider than raw ones, shrink weight stays in [0, 1].

## Deployment

Static frontend on Vercel, no backend/server dependency — `/data` is committed to the repo and served as static assets, so the deployed app has nothing that can go down except a CDN. Config is `vercel.json` at the repo root:

```json
{
  "buildCommand": "cd frontend && npm install && npm run build",
  "outputDirectory": "frontend/dist"
}
```

Redeploy with `vercel --prod` from the repo root (not `/frontend`) — the build needs the sibling `/data` directory the prebuild step copies into `frontend/public/data`.
