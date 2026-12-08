# zombie_skeleton_spider.ts — Strat: Triple — *Anvil Funnel*

Composition key: `zombie_skeleton_spider` · Roles: `['shield','flank','range']`

## Set play

1. Zombie anvil-pins the front; spiders take wrap orbit slots on the flanks the zombie doesn't cover. 2. Skeleton fires **only through the funnel** — L2 prediction on ghosting collision-free geometry. 3. `coverInLane`: skeleton holds fire until the zombie steers the player out from behind cover.

## Break condition

Zombie or skeleton dies; losing a spider degrades to `zombie_skeleton` on regroup.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['zombie_skeleton_spider']`. Full design: `design/05-strat-catalog.md`.
