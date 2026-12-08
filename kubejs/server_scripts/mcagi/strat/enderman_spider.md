# enderman_spider.ts — Strat: Siege — *Sealed Web*

Composition key: `enderman_spider` · Roles: `['utility','flank']`

## Set play

Spider wrap pins the player or their structure mouth. Enderman, unobserved under wrap pressure, executes seal-out (15 §6): doorCells sealed from outside under full 07 rules — with builderTag active it may reclaim (15 §4), stealing the wall blocks it seals with. Sealed seams get spider leap slots: digging out works (07 fairness) — into a web.

## Break condition

Enderman dies or suspension >5s (07), or spider dies pre-seal.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (append order = tie-break).
- Steps call L1–L5 primitives, the movement catalog, and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus` + `StructureProbe` (15-*.md); never rescans in-step.
- Full design: `design/16-strat-expansion.md` (this key) + `design/15-terrain-warfare.md` (mechanics).
