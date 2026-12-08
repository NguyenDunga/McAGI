# zombie_creeper.ts — Strat: Pair — *Launcher / Trapdoor*

Composition key: `zombie_creeper` · Roles: `['shield','demo']`

## Set play

Sub-variant by terrain: `lavaNear || ledgeNear` → **trapdoor**, else **launch**. *launch*: creeper primes (fuse 30t) and stands frozen; the zombie strikes it — motion-at-impact flings it under the player; blast boosts the zombie back into the fight while squad pressure holds the player beside the fuse. *trapdoor*: explosion destroys the floor block under the player's feet (vanilla griefing, no `setblock`).

## Break condition

Launch: creeper dies pre-detonation. Trapdoor: no valid spot (obsidian floor, etc.).

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['zombie_creeper']`. Full design: `design/05-strat-catalog.md`.
