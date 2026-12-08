# zombie.ts — Strat: Solo — *Pressure*

Composition key: `zombie` · Roles: `['shield']`

## Set play

1. L1 lock; L4 charge straight at the player with a slight orbit arc (ω around player, r=3) to deny doorway camping. 2. On reach, the vanilla swing does the work (L1 keeps the lock). 3. Body-block variant: slide (L4) into the player→ranged-ally shot line when the squad has one.

## Break condition

Player >24 blocks for 40t.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['zombie']`. Full design: `design/05-strat-catalog.md`.
