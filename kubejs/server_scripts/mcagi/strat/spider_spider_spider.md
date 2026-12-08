# spider_spider_spider.ts — Strat: Triple — *Triple Web*

Composition key: `spider_spider_spider` · Roles: `['flank','flank','flank']`

## Set play

Three spiders take 120° orbit slots at r=2 — a gapless wrap. Gaze-freeze rhythm rotates: the watched spider freezes, the other two advance in its window. Leaps alternate between all three. Siege interplay: on seal-out (15 §6), spiders take leap slots on the sealed seams.

## Break condition

Two of three lose contact >3s.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (append order = tie-break).
- Steps call L1–L5 primitives, the movement catalog, and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus` + `StructureProbe` (15-*.md); never rescans in-step.
- Full design: `design/16-strat-expansion.md` (this key) + `design/15-terrain-warfare.md` (mechanics).
