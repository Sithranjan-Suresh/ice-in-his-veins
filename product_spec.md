# Ice in His Veins: product specification

*Planning notes from the hackathon. For what was built and what it found, see the [README](README.md).*

## Requirements at submission

1. The app must load with a hero screen showing an animated leverage gauge and the headline finding, without a login or any setup.
2. A curated set of 5–8 QBs must have complete, accurate Pressure Fingerprint curves with confidence bands.
3. Every displayed metric must come from a formula stated on the Methodology Card. The UI must not show unexplained numbers.
4. The comparison view must support at least 2 players at once, with curves that are easy to tell apart.
5. Every player must have at least one generated insight sentence containing a computed number.
6. Someone new to the project must be able to navigate and understand the app within 90 seconds.
7. The app must run as a public static site that uses only precomputed data, with no backend.

## User stories

**US-1**
As a judge landing on the page cold, I want to see a specific headline finding with a number right away, so that I know what the project offers before I explore it.
*Acceptance criteria:*
- Headline sentence renders within 2 seconds of page load, with a real number, not placeholder text.
- Sentence is in plain English, and any jargon has a short explanation nearby.

**US-2**
As a judge, I want to select a quarterback and see their Pressure Fingerprint curve, so that I can understand how their performance changes with leverage.
*Acceptance criteria:*
- Selecting a player renders a curve across all 5 leverage bins within 1 second.
- Curve shows both EPA/play and CPOE (a toggle or a dual axis, to be decided during design).
- Player's own baseline (median-leverage performance) is visibly marked on the curve.

**US-3**
As a judge, I want to see confidence bands and understand where the data is reliable versus noisy, so that I trust the statistical soundness of the metric.
*Acceptance criteria:*
- Confidence bands are visible by default on every curve.
- A toggle exists to turn shrinkage on/off, visibly changing the curve and band width when toggled.
- Sample size (number of plays) per leverage bin is displayed on hover or as a visible label.

**US-4**
As a judge, I want to compare two quarterbacks side by side, so that I can see whether some players improve and others decline.
*Acceptance criteria:*
- User can add a second player to the same chart.
- Curves are visually distinguishable (color, legend).
- The numeric gap at the highest leverage bin is displayed as text next to the chart.

**US-5**
As a coach or front-office persona, I want a single plain-English actionable sentence per player, so that I know what to do with this information.
*Acceptance criteria:*
- Sentence is generated from real computed thresholds (e.g., the leverage bin where performance drop exceeds a defined threshold), not hardcoded per player.
- Sentence updates correctly if the underlying player selection changes.

**US-6**
As a judge unfamiliar with advanced football analytics, I want to understand the methodology in plain language, so that I can evaluate whether the metric is statistically sound without needing a stats background.
*Acceptance criteria:*
- Methodology Card explains the leverage score formula in one short paragraph plus the formula itself.
- Shrinkage/confidence-band approach is explained in one short paragraph, avoiding unexplained statistical jargon (e.g., "empirical Bayes" gets a one-sentence plain-language gloss if used at all).

## Edge cases to handle

- **Low sample size at highest leverage bin for a given player**: confidence band must widen visibly rather than the curve silently showing a misleadingly precise point estimate.
- **Player with insufficient total snaps to include reliably**: left out of the curated list during data prep, so the app never renders a broken or empty curve.
- **Missing play-by-play fields for older or unusual plays** (e.g., no CPOE on non-pass plays): excluded from the CPOE calculation specifically without breaking the EPA calculation for that bin.
- **Two identical players selected in comparison view**: prevent via UI (disable already-selected player in the second picker) rather than rendering a duplicate/degenerate comparison.
- **Slow network / data load on first visit**: show a light loading state on the hero screen, so a judge with 90 seconds never sees a blank page.

## Feature priority

**P0 (required for the demo):**
- Hero screen with animated gauge + headline finding
- Pressure Fingerprint curve rendering for the curated player list
- Confidence bands visible by default
- Comparison view with at least 2 players
- Methodology Card with stated formula
- Auto-generated actionable insight sentence per player

**P1 (should exist for full scoring, not fatal if cut under time pressure):**
- Shrinkage on/off toggle (interactive, not just applied silently)
- Sample size display per bin on hover
- Smooth curve-draw animation on player selection
- Caleb Williams-specific hero animation treatment on landing page

**P2 (nice to have, cut first if time runs short):**
- More than 2 players in comparison view simultaneously
- Additional marquee players beyond the initial 5–8
- Team-level or positional-group aggregation views
- Export/share functionality for a given player's fingerprint
