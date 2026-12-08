# enderman_zombie.ts — Strat: Triple — *Tomb*

Composition key: `enderman_zombie` · Roles: `['utility','shield']`

## Set play

1. Zombie anvil-pressures the player toward a natural wall/cliff. 2. Enderman (unobserved windows) seals the remaining exit cells against that wall — wall + build = one exit. 3. The open seam faces where the zombie's knockback pushes: the tomb has one door, and the door is a fist. 4. `lavaNear`/`ledgeNear` beyond the seam → terrain bonus steers the herd outward.

## Break condition

Enderman dies or suspension >5s.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['enderman_zombie']`. Full design: `design/05-strat-catalog.md`.
