# tests/engagement.md — Engagement groups & map (19)

Pure-logic suite over mock state; no game imports (tests/README law).

## Coverage

- **Clustering** — single-linkage chains (A–B ≤ r, B–C ≤ r, A–C > r → one
  group); singleton groups; dead/left players fall out on the next pass;
  cluster-id stability (no churn without a membership change).
- **Deal** — role table (range/demo → focus; shield/flank → spread);
  `splitMinSquad` gate (below → everyone on focus); deterministic tie-breaks
  (nearest-first, then uuid); prefer-unpinned-by-other-squads best effort.
- **Release** — assignee death/quit/outrange (> 24 blocks from the squad
  centroid for 40t) → pin released; redealt at rescore; no rescan required.
- **GroupBonus** — `pincer`/`crossfireValue`/`splitValue`/`boxCoverageGap`
  math; merge with TerrainBonus + PlayerBonus in the score sum; tie-break
  stability with all three caches.
- **Refocus** — focus death with group alive → new focus = nearest live group
  player, state stays executing → rescore; group empty → dissolve.

## Fixtures (extends harness.md)

`makePlayer(uuid, pos, tags?)`, `makeGroup(players, radius)` — clock and RNG
injection per harness conventions.