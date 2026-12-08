# spider_skeleton.ts — Strat: Pair — *Pin & Snipe*

Composition key: `spider_skeleton` · Roles: `['flank','range']`

## Set play

1. Spiders run Twin-Wrap geometry while the skeleton keeps 12–16 blocks. 2. The wrap pins the player near a fixed point → ballistic drift is tiny → near-guaranteed L2 hits. 3. Player breaks the wrap → spiders re-seal from new angles; skeleton re-takes height.

## Break condition

Either dies.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['spider_skeleton']`. Full design: `design/05-strat-catalog.md`.
