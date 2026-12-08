# enderman_skeleton.ts — Strat: Triple — *Blindside Snipe*

Composition key: `enderman_skeleton` · Roles: `['utility','range']`

## Set play

1. Skeleton double-volleys from range — the **bait**: the player watches and tracks the archer. 2. Enderman builds under the attention window (plausibility rules): walls off flanks / seals the retreat cell. 3. Skeleton re-takes an angle the wall didn't allow (L4 + jump-parkour) and triple-volleys the re-exposed player.

## Break condition

Enderman looked at >1s mid-build, or skeleton dies.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['enderman_skeleton']`. Full design: `design/05-strat-catalog.md`.
