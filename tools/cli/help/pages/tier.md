# Tier

Tiers 1–5 are difficulty presets — pure knob presets, nothing else. No
mercy knobs exist: the pack has no fairness layer by design.

| Tier | reactionTicks | cooldownMult | rescoreInterval |
|---|---|---|---|
| 1 | 12 | 1.6 | 30 |
| 2 | 9 | 1.3 | 25 |
| 3 | 6 | 1.0 | 20 |
| 4 | 3 | 0.7 | 15 |
| 5 | 1 | 0.4 | 10 |

- `reactionTicks` — delay before a squad reacts to a new target
- `cooldownMult` — attack-cadence multiplier (lower = more aggressive)
- `rescoreInterval` — ticks between scoring passes

    mcagi> /mcagi tier 5     ← apply preset (merged over current config)
    mcagi> /mcagi dump       ← first dump line shows the live knobs

Tier presets only set knobs — everything else (`squadCap`, radii,
ballistics) stays wherever you left it via `/mcagi config`.