# enderman_solo.ts — Strat: Solo — *Boxing*

Composition key: `enderman_solo` · Roles: `['utility']`

## Set play

Full spec in `design/07-enderman-boxing.md`. Trigger: player alone-or-distracted, enderman unobserved, ≥8 whitelist blocks within reach. Pattern by terrain: full cage (open) / wall-off-exit (cliff) / ceiling dome (cave); skip near fluids. Build order exits → sides → roof under plausibility rules; counterplay (dig out, look, water) preserved by design — the win condition is *time*.

## Break condition

Enderman dies or suspension >5s.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['enderman_solo']`. Full design: `design/05-strat-catalog.md`.
