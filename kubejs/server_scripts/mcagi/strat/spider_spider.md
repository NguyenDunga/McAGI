# spider_spider.ts — Strat: Pair — *Twin Wrap*

Composition key: `spider_spider` · Roles: `['flank','flank']`

## Set play

1. Both spiders parkour to **opposite** orbit slots (180° apart, r=2). 2. Gaze-freeze is the rhythm: only one orbits while watched; the other advances through the freeze windows. 3. Alternating vanilla leaps = staggered pressure from both sides. No effects.

## Break condition

Both lose contact >3s.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['spider_spider']`. Full design: `design/05-strat-catalog.md`.
