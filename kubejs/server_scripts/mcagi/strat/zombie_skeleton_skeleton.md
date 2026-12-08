# zombie_skeleton_skeleton.ts — Strat: Triple — *Crossfire*

Composition key: `zombie_skeleton_skeleton` · Roles: `['shield','range','range']`

## Set play

1. Zombie shield-front. 2. Two skeletons merge to *different* predicted angles (±15°) and loose staggered by 6t — double-volleys each — arrow pincer at head level (sync bonus).

## Break condition

Either skeleton dies.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['zombie_skeleton_skeleton']`. Full design: `design/05-strat-catalog.md`.
