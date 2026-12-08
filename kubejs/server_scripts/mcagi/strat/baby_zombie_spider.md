# baby_zombie_spider.ts — Strat: Triple — *Ride & Raid*

Composition key: `baby_zombie_spider` · Roles: `['flank','flank']`

## Set play

1. Baby mounts the spider (`ride`) — vanilla spider-jockey form: one fast leaping assault unit crossing terrain adults can't. 2. Jockey orbits/charges (spider leaps do the approach); baby harass quirks keep the player's aim committed to the front. 3. Alternating spider leaps + baby darts — staggered pressure from a single moving target. No effects.

## Break condition

Spider dies (baby degrades to solo raid on regroup).

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['baby_zombie_spider']`. Full design: `design/05-strat-catalog.md`.
