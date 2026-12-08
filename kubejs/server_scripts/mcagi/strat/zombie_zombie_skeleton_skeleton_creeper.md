# zombie_zombie_skeleton_skeleton_creeper.ts — Strat: Five-mob — *Anvil Storm*

Composition key: `zombie_zombie_skeleton_skeleton_creeper` · Roles: `['shield','shield','range','range','demo']`

## Set play

1. Double anvil: two zombies alternate body-blocks, steering the player into the funnel mouth. 2. Two skeletons take funnel angles — crossfire with double-volleys; triple on long windows. 3. Creeper primes and freezes at the funnel mouth — the stationary fuse *is* the closing wall; the only open lane is through the blast radius. 4. Finisher: a surviving zombie melee-strikes the frozen creeper — the anvil closes with a bang.

## Break condition

Both skeletons die or both zombies die (regroup → next-best).

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['zombie_zombie_skeleton_skeleton_creeper']`. Full design: `design/05-strat-catalog.md`.
