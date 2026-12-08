# spider_creeper.ts — Strat: Pair — *Fuse Center*

Composition key: `spider_creeper` · Roles: `['flank','demo']`

## Set play

The purest expression of the settled rules — the player is pinned, the fuse is stationary, nobody moves the creeper. 1. Spiders wrap and hold the player at fixed radius. 2. Creeper L1-approaches and primes (fuse 35t) at the wrap center — frozen, hissing; leaving the blast radius means leaving the wrap, which re-centers them. 3. Panic-retreat from the hiss is met by spider leaps re-centering the player on the fuse.

## Break condition

A spider dies pre-prime or the creeper dies pre-detonation.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['spider_creeper']`. Full design: `design/05-strat-catalog.md`.
