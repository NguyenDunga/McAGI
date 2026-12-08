# zombie_skeleton_creeper.ts — Strat: Quad — *Siege Trio*

Composition key: `zombie_skeleton_creeper` · Roles: `['shield','range','demo']`

## Set play

1. Zombie anvil-pins: body-blocks steer the player away from open space toward the skeleton's lane. 2. Skeleton suppresses with double-volleys down that lane — ghosting keeps the zombie out of the shot math. 3. Creeper primes and freezes; terrain picks the finisher — `lavaNear`/`ledgeNear` → trapdoor under the player's feet, else the zombie melee-strikes the frozen creeper while the volley pins the player beside it.

## Break condition

Zombie or skeleton dies pre-finisher; creeper loss → regroup scores `zombie_skeleton`.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['zombie_skeleton_creeper']`. Full design: `design/05-strat-catalog.md`.
