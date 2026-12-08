# skeleton_zombie_creeper.ts — Strat: Triple — *Air Bomb*

Composition key: `skeleton_zombie_creeper` · Roles: `['range','shield','demo']`

## Set play

Mortar lob: vertical pop, horizontal steer, overhead drop. 1. Creeper primes (fuse 45t), frozen. 2. Zombie charges and melee-strikes it — high `v_y`, low `v_h` pops it near-vertically (**cannon**). 3. Skeleton arrow-strike nudges the rising creeper horizontally onto predicted pos (**steer**) → mortar arc. 4. `coverInLane` → aim the mortar at the cover block (line-clear) then a free L2 shot. 5. Skeleton keeps range pressure; zombie re-pops if the first bomb was dodged.

## Break condition

Creeper dies pre-detonation or zombie dies pre-pop.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['skeleton_zombie_creeper']`. Full design: `design/05-strat-catalog.md`.
