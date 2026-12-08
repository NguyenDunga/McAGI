# spider.ts — Strat: Solo or any squad — *Wrapper*

Composition key: `spider` · Roles: `['flank']`

## Set play

1. Gaze-lurk: stand still while watched (vanilla rule — free). 2. L4 wall-climb to a flanking angle (120° off player facing), then orbit inward at r=2; ≥2 spiders occupy opposite slots. 3. On adjacency: L1 + vanilla leap. No effects.

## Break condition

—

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['spider']`. Full design: `design/05-strat-catalog.md`.
