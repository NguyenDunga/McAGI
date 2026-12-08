# baby_zombie.ts — Strat: Baby solo — *Raid*

Composition key: `baby_zombie` · Roles: `['flank']` (baby raider profile)

## Set play

1. L1 lock + sprint pressure with jump-on-demand parkour; circles hot, darts into melee range, backs off the counter-swing window (`harass`). 2. Small hitbox = swings whiff over it — a screen burning player attention while strats set up. 3. Jockey degrade: mounts a squad spider if verified (VERIFY #7), else solo harassment.

## Break condition

Player >32 blocks for 20t (fast mob gives up).

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['baby_zombie']`. Full design: `design/05-strat-catalog.md`.
