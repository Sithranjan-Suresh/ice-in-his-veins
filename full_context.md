# Ice in His Veins: project context

*Planning notes from the hackathon. For what was built and what it found, see the [README](README.md).*

## Vision

**One sentence:** A metric that shows how an NFL quarterback's decision-making and efficiency change as game leverage rises, including where and by how much, with the uncertainty visible.

**One paragraph:** Sports media and most public analytics judge "clutch" by feel. The evidence is usually a highlight reel of game-winning drives, or one aggregate stat with no sample size and no baseline. Ice in His Veins asks a narrower question: does this player's performance rise, hold steady, or drop as leverage increases, and at what point does it change? The answer is a Pressure Fingerprint, a per-player curve of EPA/play and CPOE across leverage bins. It uses a leverage score built from a formula with no hand-picked weights, and confidence bands that account for small samples in the highest-pressure bins. The project is for the AQX Sports Analytics Data Bowl 2.0, which judges actionable insight, sound methodology, and clear communication to a non-technical audience.

## Problem

Most claims about clutch play can't be tested. Some are a phrase ("ice in his veins"). Some are a count ("14 game-winning drives") with no denominator or baseline. Others rest on small, unadjusted samples that are mostly noise. Defensive coordinators deciding whether to bring pressure, and front offices deciding who to build around, don't have a rigorous tool for this. No widely available public metric separates a leverage-driven change from noise, states its baseline, and ties the result to an in-game decision.

## Target users

- **Defensive coordinators and opposing coaches** use film study and generic scouting reports to decide when to pressure a quarterback in high-leverage moments. "He might get rattled late" isn't enough to base that decision on.
- **Front offices and scouts** support clutch claims with counting stats such as game-winning drives and fourth-quarter comebacks. Those don't control for opportunity, sample size, or opponent strength, so they can't tell an elite decision-maker from a player who had more chances.
- **Fans and media who follow analytics** have no accessible way to check clutch claims or compare players.
- **Hackathon judges** are the main audience for this build. They score analytical insight, statistical soundness, practical application, and clarity for a non-technical audience.

## User journey

1. Land on the hero screen, with an animated leverage gauge and the headline finding in plain English.
2. Select a quarterback from a short list of well-known names.
3. Watch the Pressure Fingerprint draw: EPA/play and CPOE across five leverage bins, with confidence bands, compared with the player's own baseline and the league average.
4. Toggle shrinkage to see how much of the curve is reliable and how much is noise at high leverage.
5. Add a second quarterback and compare the curves.
6. Read the generated insight sentence for that player.
7. Return to the hero screen and end on the headline stat.

## Core features at submission

- **Leverage-Weighted Performance Index (LPI)**, computed per play from public play-by-play data. The leverage score comes from a formula using win probability, score differential, time remaining, and down and distance.
- **Pressure Fingerprint curves** for 5–8 well-known QBs (Mahomes, Burrow, Allen, Jackson, Prescott, C. Williams, plus 1–2 optional additions), showing EPA/play and CPOE by leverage bin.
- **Empirical-Bayes shrinkage** toward the league average for bins with few snaps, with confidence bands on every curve.
- **Baseline comparison** against the player's own median-leverage performance and the league average in the same bin.
- **Comparison view** that overlays two or more players.
- **Generated insight sentence** per player (e.g., "Blitzing [Player] above leverage level 7 drops CPOE by X%").
- **Methodology card** that explains the LPI formula and shrinkage in plain language.
- **Landing page** with an animated hero visual featuring Caleb Williams.

## What makes it different

- The leverage formula is shown in full, which answers the judging question "how statistically sound were your methods".
- Confidence bands and shrinkage are visible and interactive. Most competing "clutch" projects won't do this, and it is the strongest answer to the criticism that clutch is mostly noise.
- Each player gets a generated sentence a coach could act on, which addresses the "practical application" criterion.
- The names "Pressure Fingerprint" and "Ice in His Veins" are easy to remember.

## Technical overview

- **Data source:** public NFL play-by-play from nflverse, through `nfl_data_py` or the nflverse GitHub releases (CSV/Parquet). It includes win probability, EPA, CPOE, down and distance, score, and time remaining for each play, and the public analytics community already uses it widely.
- **Architecture:** a Python pipeline computes the metric and every player curve ahead of time and exports static JSON per player. The frontend reads that JSON. There is no live backend, so no server can fail during the demo.
- **Key technical bets:** the leverage formula has to be defensible and still short enough to explain in one sentence, and it is the decision that will get the most scrutiny. Shrinkage is the feature most likely to set the project apart, so users must be able to toggle it.

## Demo flow

The demo script was written separately in Phase 4. It opens with the hero, compares the old stat with the new metric, shows the methodology card with the shrinkage toggle, compares two players, reads an insight sentence, and closes on the headline stat.

## Success metrics

- **Technical:** the LPI is correct and reproducible for every included player, the shrinkage and confidence bands are mathematically sound, and the methodology card matches the formula the code uses.
- **Product:** after 90 seconds, a judge with no football analytics background can restate the main finding unprompted.
- **Competitive:** a top 3 finish in the AQX Sports Analytics Data Bowl 2.0, with scores at or near the ceiling on "Analytical Insight" and "Data Presentation".

## Future expansion

- **Other positions:** running backs (yards over expected under pressure), receivers and tight ends (catch rate over expected on high-leverage targets), and offensive lines (pressure rate allowed by leverage), once the QB version is validated.
- **Teams:** offense and defense fingerprints for team-building and game planning.
- **In-season updates:** a weekly refresh of the pipeline, which could make this a working coaching and scouting tool.
