# skeleton_skeleton_skeleton.ts — Strat: Triple — *Rolling Barrage*

Composition key: `skeleton_skeleton_skeleton` · Roles: `['range','range','range']`

## Set play

Three skeletons at staggered heights/angles with volley cooldowns staggered ⅓ apart — zero dead time: one draws, one looses, one repositions. Plunging fire (15 §7) whenever roofAbove/coverInLane — high arcs over cover into structures. Per-skeleton triple-volleys on long tracking windows; three post-dodge arrows converge from different angles.

## Break condition

All three lose LOS >2s (vanilla); losing one degrades to skeleton_skeleton geometry via regroup.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (append order = tie-break).
- Steps call L1–L5 primitives, the movement catalog, and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus` + `StructureProbe` (15-*.md); never rescans in-step.
- Full design: `design/16-strat-expansion.md` (this key) + `design/15-terrain-warfare.md` (mechanics).
