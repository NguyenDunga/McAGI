# creeper.ts — Strat: Solo — *Lurker*

Composition key: `creeper` · Roles: `['demo']`

## Set play

1. L1 lock, approach; never early-detonate (saved for strats). 2. Cornered fallback: if the player is <2.5, vanilla hiss/detonate — the boring-death fallback, allowed only when nothing better is executable.

## Break condition

—

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['creeper']`. Full design: `design/05-strat-catalog.md`.
