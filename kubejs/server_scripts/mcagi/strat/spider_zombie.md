# spider_zombie.ts — Strat: Pair — *Pincer*

Composition key: `spider_zombie` · Roles: `['shield','flank']`

## Set play

1. Zombie anvil-pressures the front (body-block steers toward open space); spider takes the orbit slot 120° off the push axis. 2. Player pushed toward the spider meets the leap; pushed back, meets the zombie — no side is neutral. 3. `ledgeNear`: the pincer steers the knockback off the edge.

## Break condition

Either dies.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['spider_zombie']`. Full design: `design/05-strat-catalog.md`.
