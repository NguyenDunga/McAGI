# skeleton_skeleton.ts — Strat: Pair — *Overwatch Rotation*

Composition key: `skeleton_skeleton` · Roles: `['range','range']`

## Set play

1. Both skeletons take different angles/heights (L4 orbit + jump-parkour). 2. Alternating suppression: A double-volleys to keep the player moving while B repositions — staggered pressure, no dead time. 3. Triple-volleys whenever the tracking window allows — the post-dodge arrow punishes the only escape the double left open.

## Break condition

Both die or LOS lost >2s (vanilla).

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['skeleton_skeleton']`. Full design: `design/05-strat-catalog.md`.
