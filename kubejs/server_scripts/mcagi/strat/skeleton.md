# skeleton.ts — Strat: Solo — *Anchor*

Composition key: `skeleton` · Roles: `['range']`

## Set play

1. Keep 10–14 blocks: L4 strafe-circle at r=12; backpedal impulse when the player is <7. 2. Every `40·cooldownMult` ticks: L2 volley at predicted position — default double (high + low); triple when the tracking window ≥ `predictWindow`. Vanilla draw sound is the tell.

## Break condition

LOS lost >2s (vanilla rule).

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['skeleton']`. Full design: `design/05-strat-catalog.md`.
