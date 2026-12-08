# enderman_squad.ts — Strat: Five-mob — *Bait-box + Builder route*

Composition key: `enderman_squad` · Roles: `['utility','shield','range',...]`

## Set play

1. Front duo (zombie/skeleton) L1-locked, openly advancing (bait). 2. Enderman, unobserved, executes boxing or builder-route on the player's blind side — walls off escape, leaving one **false exit** the front duo herds toward. 3. False exit leads into a skeleton L2 lane or creeper prime zone. The bait IS the mechanic — the player watching zombies leaves the enderman free (vanilla look rule satisfied naturally).

## Break condition

Enderman dies or player looks at it ≥1s.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['enderman_squad']`. Full design: `design/05-strat-catalog.md`.
