# zombie_skeleton.ts — Strat: Pair — *Shield & Volley*

Composition key: `zombie_skeleton` · Roles: `['shield','range']`

## Set play

1. Zombie body-blocks the lane between player and skeleton (L4 slide); skeleton takes high ground / range edge. 2. Skeleton rotate-merges to predicted pos; L2 arrow over the zombie's shoulder (solver includes zombie height offset), every cooldown. 3. Zombie peels: L4 dash to interpose when the player closes on the skeleton.

## Break condition

Skeleton dead or zombie dead.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['zombie_skeleton']`. Full design: `design/05-strat-catalog.md`.
