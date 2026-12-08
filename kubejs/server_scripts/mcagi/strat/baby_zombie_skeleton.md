# baby_zombie_skeleton.ts — Strat: Triple — *Screen & Pierce*

Composition key: `baby_zombie_skeleton` · Roles: `['flank','range']`

## Set play

1. Baby harass quirks dart in front of the skeleton — small hitbox eats aim and swings. 2. Skeleton fires from behind the screen; ghosting means the shot line is never occluded by the baby. 3. Double-volley the moment the player commits to the baby — the low arrow catches the forward dodge.

## Break condition

Baby or skeleton dies.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['baby_zombie_skeleton']`. Full design: `design/05-strat-catalog.md`.
