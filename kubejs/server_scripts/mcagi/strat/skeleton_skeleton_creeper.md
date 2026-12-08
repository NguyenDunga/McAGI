# skeleton_skeleton_creeper.ts — Strat: Triple — *Double Boost Bomb*

Composition key: `skeleton_skeleton_creeper` · Roles: `['range','range','demo']`

## Set play

One creeper, two mid-air impulses — the boost *is* the re-aim. 1. Creeper primes (fuse 50t), frozen. 2. Skeleton A arrow-strikes it → low arc toward current predicted pos. 3. Skeleton B arrow-strikes the *flying* creeper → in-flight re-aim correction onto the new predicted pos → overhead airburst reading as a guided bomb. 4. Both skeletons run staggered suppression so the player stays under the bomb path.

## Break condition

Creeper dies pre-first-strike, or both skeletons die.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['skeleton_skeleton_creeper']`. Full design: `design/05-strat-catalog.md`.
