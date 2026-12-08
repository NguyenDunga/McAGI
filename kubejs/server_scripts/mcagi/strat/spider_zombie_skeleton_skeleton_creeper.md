# spider_zombie_skeleton_skeleton_creeper.ts — Strat: Five-mob — *Full Web*

Composition key: `spider_zombie_skeleton_skeleton_creeper` · Roles: `['flank','flank','shield','range','range','demo']`*

## Set play

1. Spiders take wrap orbit slots around the player; the zombie anvil-pins the front gap. 2. Two skeletons fire through the web's open lane (ghosting geometry) — high + low volleys down the corridor. 3. Creeper primes and freezes at the wrap center — fuse-center at scale: leaving the blast radius means leaving the wrap, and the wrap re-centers. 4. Degrades, never deadlocks: spider death → slot re-seals; skeleton loss → regroup scores `zombie_spider`-family strats.

## Break condition

Zombie or creeper dies pre-phase-3. *Note: role list is the six-slot superset; the brain's `required` trimming applies.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['spider_zombie_skeleton_skeleton_creeper']`. Full design: `design/05-strat-catalog.md`.
