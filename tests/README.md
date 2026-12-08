# tests/ — Design Summary

vitest suite for the pack's pure logic. **No game imports allowed** — solvers,
the commit loop, scoring, and plausibility rules are plain TS functions over
mock state, so tests run without a Minecraft instance. Full spec:
`design/08-perf-testing.md`.

## What's tested here

| Area | Coverage |
|---|---|
| Solvers | `solveBallistics` / `fling` fit against M0 flight telemetry (100 logged test arrows); regression-locked constants |
| Commit loop | Scoring determinism, break/regroup transitions, leader transfer on death, dissolve-on-no-LOS — the squad state machine as pure logic over mock state |
| Scoring | Terrain-bonus math, sync/spectacle bonuses, whiff penalties, deterministic tie-breaks |
| Plausibility (07) | Enderman whitelist filtering, reach chains (4-block / adjacent-to-plan), build order (exits → sides → roof), rate limit |
| Ghosting (03) | Drift-cancel removes teammate-push deltas from intended velocity; formation geometry holds under simulated push noise |

## Suites (one .md per planned test file)

| Suite doc | Covers |
|---|---|
| `harness.md` | Fixtures & mock world — `makeMob`/`makeSquad`/`mockLevel`/clocks/injected RNG |
| `ballistics.md` | `solveBallistics` + fling solver + volley geometry (VERIFY #4 fit) |
| `commit-loop.md` | Squad state machine, step lifecycle (12), fail-open injection (14) |
| `scoring.md` | Terrain/sync/spectacle/whiff math, PlayerBonus merge, effective weights (13) |
| `plausibility.md` | Enderman whitelist/reach/order/rate-limit rules (07) |
| `ghosting.md` | Drift-cancel arithmetic, formation hold under push noise (03/09) |
| `movement.md` | Orbit/slot/range convergence, parkour feasibility, guards, stuck-break FSM (09) |
| `adaptation.md` | Tag decay, reactive re-score rate limit, quirk dispatch, peek (10) |
| `reachability.md` | ReachClass solver ordering, sealed detection, no-cheat law (15 §3) |
| `engagement.md` | Group clustering, engagement-map deal/release, GroupBonus math, refocus transitions (19) |

## Rules

- `tests/*` may import anything pure — never anything that touches the game
  API (`ServerEntity`, KubeJS runtime). If a test needs the game, it belongs in
  the arena (`dev-instance/`) or the M0 VERIFY list instead.
- Every milestone ends with: typecheck clean, tests green, arena run, and a
  decision-log line in `OUTLINE.md` if anything settled changed.