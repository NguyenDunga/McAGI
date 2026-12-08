# baby_zombie_creeper.ts — Strat: Triple — *Live Screen*

Composition key: `baby_zombie_creeper` · Roles: `['flank','demo']`

## Set play

1. Creeper L1-approaches, primes (fuse 35t), freezes — stationary fuse, no launcher needed. 2. Baby harassment keeps the player *next to the fuse* — darts in, forces swings, occupies the space around the creeper. 3. Hiss-panic escape is met by baby speed re-occupying the gap; the fuse wins the waiting game.

## Break condition

Creeper dies pre-prime or baby dies pre-detonation.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['baby_zombie_creeper']`. Full design: `design/05-strat-catalog.md`.
