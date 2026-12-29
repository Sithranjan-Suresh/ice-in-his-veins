# Ice in His Veins: engineering specification

*Planning notes from the hackathon. For what was built and what it found, see the [README](README.md).*

This is a design document with no code. An engineer should be able to build from it without making further design decisions.

## Architecture

```
┌─────────────────────────┐
│   nflverse play-by-play  │   (public data, via nfl_data_py or
│   data (CSV/Parquet)     │    nflverse GitHub data releases)
└─────────────┬────────────┘
              │  offline, one-time (pre-hackathon-submission) batch job
              ▼
┌─────────────────────────┐
│  Data Pipeline (Python)  │
│  - filter to curated QBs │
│  - compute leverage score│
│  - bin into 5 leverage   │
│    tiers                 │
│  - compute EPA/play,     │
│    CPOE per bin           │
│  - apply empirical-Bayes │
│    shrinkage per bin      │
│  - compute confidence     │
│    bands per bin          │
│  - generate actionable    │
│    insight sentences      │
└─────────────┬────────────┘
              │  writes static JSON, one file per player
              ▼
┌─────────────────────────┐
│  /data/players/*.json     │  (static assets, committed to repo)
│  /data/league_avg.json    │
└─────────────┬────────────┘
              │  fetched at runtime by frontend (static fetch, no live backend)
              ▼
┌─────────────────────────┐
│  Frontend (React SPA)     │
│  - Hero screen             │
│  - Fingerprint view        │
│  - Comparison view         │
│  - Methodology card        │
│  - Insight panel           │
└─────────────────────────┘
              │
              ▼
        Deployed static site
     (Vercel / Netlify / GitHub Pages)
```

There is no live backend at demo time. The pipeline does all the computation offline, once, and the frontend reads the JSON it writes. No server can go down during judging, and anyone can reproduce the submission with one pipeline script and a static frontend build.

## Data model

**Leverage bins**: 5 bins per player, set by quantiles or fixed thresholds of the leverage score. To be decided during data exploration. Quantiles are preferred because each bin then has a similar sample size before shrinkage.

**Per-player JSON schema** (`/data/players/{player_id}.json`):
```
{
  "player_id": string,
  "player_name": string,
  "team": string,
  "season_scope": string,        // e.g., "2023-2025", the seasons included
  "total_plays": integer,
  "baseline_epa": float,          // player's own median-leverage EPA/play
  "baseline_cpoe": float,
  "bins": [
    {
      "bin_index": integer (1-5),
      "leverage_range": [float, float],
      "n_plays": integer,
      "epa_per_play_raw": float,
      "epa_per_play_shrunk": float,
      "cpoe_raw": float,
      "cpoe_shrunk": float,
      "confidence_interval_epa": [float, float],
      "confidence_interval_cpoe": [float, float],
      "league_avg_epa": float,
      "league_avg_cpoe": float
    }
    // ... 5 bins total
  ],
  "actionable_insight": {
    "sentence": string,             // pre-generated, e.g., "Blitzing [Player] above leverage level 7 drops CPOE by X%"
    "trigger_bin_index": integer,   // which bin the insight is anchored to
    "metric_delta": float
  }
}
```

**League baseline JSON** (`/data/league_avg.json`): the same bin structure, aggregated across all qualifying QBs. It is the comparison line on every fingerprint chart.

**Player index JSON** (`/data/players_index.json`): a short list of `{player_id, player_name, team, headshot_url}`, so the player picker can load without the full per-player data.

## Metric computation

1. **Leverage score per play**: one documented formula that combines win probability (distance from 0.5, scaled), score differential, time remaining, and down and distance. The exact form is decided during the build. It must be a formula, not four hand-weighted categories, and the Methodology Card must state it in full.
2. **Binning**: assign each play to one of 5 quantile-based leverage bins. The quantiles are league-wide, so bins are the same for every player.
3. **Raw metric per bin**: EPA/play and CPOE as simple means within each player-bin group.
4. **Empirical-Bayes shrinkage**: pull each player-bin mean toward the league mean for that bin. The fewer plays in the bin (`n_plays`), the harder the pull.
5. **Confidence intervals**: computed per bin from the standard error of the shrunk estimate, and drawn as the band on the chart.
6. **Insight sentence**: for each player, find the first bin where the shrunk metric crosses a set threshold relative to the player's own baseline, and fill the sentence template from that bin. Thresholds must be computed, not written per player, to meet US-5 in the product spec.

## Frontend

- **Framework**: React SPA with functional components and hooks.
- **Routing**: none. Local component state switches between the hero, fingerprint, and comparison views, because nothing needs its own URL at this scope.
- **Component hierarchy**:
  - `App`
    - `HeroScreen` (gauge animation, headline finding, button into the main app)
    - `MainDashboard`
      - `PlayerSelector` (reads `players_index.json`)
      - `FingerprintChart` (draws one or more player curves from the per-player JSON)
      - `ShrinkageToggle` (switches `FingerprintChart` between raw and shrunk values)
      - `MethodologyCard` (formula and explanation)
      - `InsightPanel` (shows `actionable_insight.sentence` for the selected player)
      - `ComparisonControls` (adds and removes players, up to about 3)
- **Charting**: any library that can layer a line over a shaded area for the confidence band.
- **State management**: local React state in `MainDashboard` holds the selected players, the shrinkage toggle, and the loaded JSON. No global state library is needed.
- **Data fetching**: static `fetch()` calls to the JSON files. The files are small, so a brief skeleton state is enough.

## Pipeline

The offline data pipeline takes the place of a backend.

- **Structure**: Python stages for (1) ingesting nflverse data, (2) leverage scores, (3) binning, (4) shrinkage and confidence intervals, (5) insight sentences, and (6) JSON export to `/data`.
- **Reproducibility**: the pipeline must rerun from raw nflverse data to the final JSON, so a judge can see how any number was derived.
- **No LLM needed**: the metric is deterministic. If time allows, an LLM could phrase the insight sentence from the computed values (P2). A string template is enough and safer for a live demo.

## External integrations

- **nflverse data**, through the `nfl_data_py` package or the nflverse GitHub releases. It is public and free, needs no API key, and is the only external data source.
- No sponsor APIs, because this hackathon has none.
- No authentication anywhere in the product.

## Deployment

- **Hosting**: one static React build on Vercel, Netlify, or GitHub Pages, with the precomputed `/data/*.json` files served as static assets. The README links to the public URL.
- **Repository structure**: `/pipeline` (rerunnable scripts), `/data` (generated JSON, committed so results are reproducible and the frontend needs nothing external at runtime), `/frontend` (React app), and `/README.md` (pitch, headline finding, methodology summary, screenshots, live link).
- **Submission checklist**:
  1. The pipeline runs end to end without errors.
  2. The JSON output matches the schema above.
  3. The deployed frontend loads within a few seconds on a first visit.
  4. The README opens with the headline finding and a screenshot, because the submission is graded on presentation and doesn't require a demo video.
