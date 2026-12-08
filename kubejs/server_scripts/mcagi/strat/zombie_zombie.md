# zombie_zombie.ts — Strat: Pair — *Anvil*

Composition key: `zombie_zombie` · Roles: `['shield','shield']`

## Set play

1. Both zombies approach staggered ~90° apart so the player is herded *between* them; jump-on-demand keeps contact through rough terrain. 2. Alternating body-block lane slides (ghosting lets them overlap) — vanilla knockback does the steering. 3. Terrain hook: `ledgeNear`/`lavaNear` steers the anvil shove toward the hazard.

## Break condition

Both lose LOS >2s.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['zombie_zombie']`. Full design: `design/05-strat-catalog.md`.
