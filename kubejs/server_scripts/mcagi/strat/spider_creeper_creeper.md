# spider_creeper_creeper.ts — Strat: Siege — *No Safe Side*

Composition key: `spider_creeper_creeper` · Roles: `['flank','demo','demo']`

## Set play

Spiders wrap and hold — the wrap is the anchor. Two creepers prime at opposite sides of the wrap center (staggered 40/50t), frozen and hissing on two bearings; panic-retreat from either hiss is met by spider leaps re-centering on the other fuse. Structure variant: on StructureProbe.kind='house', fuses prime against two wall faces instead — breach + pin in one strat.

## Break condition

A spider dies pre-prime, or either creeper dies pre-detonation.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (append order = tie-break).
- Steps call L1–L5 primitives, the movement catalog, and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus` + `StructureProbe` (15-*.md); never rescans in-step.
- Full design: `design/16-strat-expansion.md` (this key) + `design/15-terrain-warfare.md` (mechanics).
