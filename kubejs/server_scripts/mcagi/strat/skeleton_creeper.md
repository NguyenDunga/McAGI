# skeleton_creeper.ts — Strat: Pair — *Airburst + Line-clear*

Composition key: `skeleton_creeper` · Roles: `['range','demo']`

## Set play

1. Skeleton pins the player with L2 pressure (no effects). 2. Creeper primes (fuse 40t, frozen); the skeleton arrow-strikes it — motion-at-impact arcs it to the player's predicted position → **airburst**. 3. If `coverInLane`: detonate the cover block instead (**line-clear**), then a free L2 shot through the new lane.

## Break condition

Creeper dies pre-detonation.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['skeleton_creeper']`. Full design: `design/05-strat-catalog.md`.
