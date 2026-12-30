# Ice in His Veins

Do NFL quarterbacks play differently when the game is on the line? This project scores 63,554 dropbacks by game pressure, measures nine quarterbacks at each pressure level, and shows how much of the "clutch" gap between them comes from small samples.

**Live site:** [iceinhisveins.vercel.app](https://iceinhisveins.vercel.app) · 2nd place, AQX Sports Analytics Data Bowl 2.0

![Scrolling through the site](docs/demo.gif)

Screenshots: [opening](docs/screenshot-hero.png), [dashboard](docs/screenshot-dashboard.png)

## What I found

- **Small samples double the apparent clutch gap.** In the highest-pressure tier, the raw gap in completion percentage over expected (CPOE) between the best and worst of the nine is 8.2 points. After correcting for sample size it is 4.0.
- **No single quarterback's shift is proven.** The largest are Josh Allen, who gains 0.13 EPA per play over his own baseline in tier 5, and Caleb Williams, who loses 0.13 in tier 4. Both 95% intervals include zero, and so does the strongest shift for each of the other seven. Three seasons isn't enough data to call any of them clutch.

## How it works

1. **Score every play for leverage, 0 to 10.** The score is the geometric mean of four factors, each between 0 and 1: how close win probability is to 50%, how close the score is, how little time is left, and how decisive the down and distance is. The factors aren't weighted.

   ```
   leverage = 10 × (closeness × tightness × urgency × criticality)^(1/4)
   ```

2. **Split plays into five tiers.** The cutoffs are league-wide quintiles, so they are the same for every quarterback.

3. **Correct for sample size.** A quarterback can have as few as 143 plays in a tier. Empirical-Bayes shrinkage pulls each tier average toward the league average for that tier, and pulls harder when there are fewer plays. The strength of the pull is estimated from the data. You can turn the correction off in the app.

4. **Test each shift.** For each quarterback, the pipeline takes the strongest change from his tier 3 baseline and computes a 95% interval that includes the error in both tiers. The app only gives coaching advice if that interval excludes zero. None currently does.

## Does the correction help?

[`pipeline/backtest.py`](pipeline/backtest.py) fits everything on earlier seasons and predicts each quarterback's tier averages in the next one. It scores mean squared error against what happened, for quarterbacks with at least 40 plays in the tier in both periods.

| Trained on | Predicts | Metric | Predictions | Error vs. raw averages | Error vs. league average |
|---|---|---|---|---|---|
| 2023 | 2024 | EPA | 131 | 31% lower | 12% lower |
| 2023 | 2024 | CPOE | 117 | 34% lower | the same |
| 2023 and 2024 | 2025 | EPA | 142 | 33% lower | 8% higher |
| 2023 and 2024 | 2025 | CPOE | 133 | 33% lower | 5% higher |

So the corrected averages are a much better guess than the raw ones. They don't reliably beat guessing the league average, which fits the finding above: at a single pressure level, there isn't much proven difference between quarterbacks.

[pipeline/README.md](pipeline/README.md) covers the formula and data in detail.

## Data

The data is nflverse play-by-play for 2023 to 2025, filtered to dropbacks with a valid EPA: 63,554 plays by 188 passers. The app covers Mahomes, Burrow, Allen, Jackson, Prescott, Hurts, Stroud, Williams and Maye. Each has at least 800 dropbacks and at least 40 in every tier.

nflverse revises its EPA and CPOE models over time, so a fresh download gives slightly different numbers. The filtered plays are saved in [`pipeline/snapshot`](pipeline/snapshot) so the results here can be reproduced exactly.

## Limitations

- It doesn't adjust for opponent strength. A quarterback's high-leverage numbers may partly reflect better defenses in close games.
- Each insight card picks the strongest of four comparisons (two tiers, two metrics) and doesn't correct for that choice, so the intervals are a little optimistic.
- It isn't a strong forecast. See the backtest below.

## Run it

You need Python 3.11 or newer and Node 22.12 or newer.

```bash
pip install -r pipeline/requirements.txt
pytest pipeline/tests -v
python pipeline/run_pipeline.py      # rebuilds /data from the snapshot
python pipeline/backtest.py          # checks it against later seasons

cd frontend
npm ci
npm run dev
```

To download the latest nflverse data instead, install `pipeline/requirements-refresh.txt` and run `python pipeline/run_pipeline.py --refresh`.

GitHub Actions runs the 11 tests, rebuilds `/data` and fails if it differs from the committed files, then lints and builds the site.

## Repository

- [`pipeline`](pipeline): Python pipeline. The per-tier averages and variances are computed in SQL with [DuckDB](https://duckdb.org), in [`metrics.py`](pipeline/metrics.py).
- [`data`](data): the JSON the site reads
- [`frontend`](frontend): React site
- `full_context.md`, `product_spec.md`, `engineering_spec.md`: planning notes from the hackathon. The code has changed since.

This is the query behind each quarterback's tier averages:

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
WHERE id IN (SELECT unnest(?))
GROUP BY id, bin_index
ORDER BY id, bin_index
```

## Deployment

Vercel builds the site from `main` using `vercel.json`. The site is static and has no backend.

## Credits

Play-by-play data comes from [nflverse](https://github.com/nflverse/nflverse-data), under CC BY 4.0.
