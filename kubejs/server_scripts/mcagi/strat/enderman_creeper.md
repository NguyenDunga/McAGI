# enderman_creeper.ts — Strat: Triple — *Sealed Room*

Composition key: `enderman_creeper` · Roles: `['utility','demo']`

## Set play

1. Creeper approaches, primes (fuse 45t), freezes — stationary fuse; the box replaces the launcher entirely. 2. Enderman boxes **around player + fuse**: walls contain the blast and deny every escape cell. 3. The player mines toward exits that are walls; the room closes on the hiss — an ordinary-looking box that buries the explosion.

## Break condition

Enderman dies pre-seal or creeper dies pre-detonation; mined-through → regroup.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['enderman_creeper']`. Full design: `design/05-strat-catalog.md`.
