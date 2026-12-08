# creeper_creeper.ts — Strat: Pair — *Double Fuse*

Composition key: `creeper_creeper` · Roles: `['demo','demo']`

## Set play

Two stationary fuses, no escape side. 1. Both creepers approach from **opposite sides** (L1); each primes at 6 blocks — fuse 40t / 50t staggered — and freezes; the player must pick a side, both tick. 2. As fuse A nears 10t remaining and the player backs off, fuse B detonates behind. 3. Zero launcher needed — pincer geometry comes purely from vanilla L1 approach (inert rule).

## Break condition

Either creeper dies pre-prime.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['creeper_creeper']`. Full design: `design/05-strat-catalog.md`.
