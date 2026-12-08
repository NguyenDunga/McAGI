# full_squad.ts — Strat: Composite — *The Play* (finale)

Composition key: `full_squad` · Roles: composite of all roles

## Set play

1. Funnel: zombies interpose L/R, enderman walls the flanks (semi-cheat, plausible). 2. Volley: skeletons crossfire down the funnel (as `zombie_skeleton_skeleton`). 3. Finisher by terrain: trapdoor (lava/ledge) or airburst (open sky) or panic_pump (≥3 players: prime creeper, shove into pack center, charge, boom). 4. Any step break → regroup → next-best strat (the loop).

## Break condition

Any step break → regroup.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['full_squad']`. Full design: `design/05-strat-catalog.md`.
