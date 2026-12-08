# zombie_zombie_zombie.ts — Strat: Triple — *Pincer Mill*

Composition key: `zombie_zombie_zombie` · Roles: `['shield','shield','shield']`

## Set play

Three zombies take 120° approach lanes (STEERED arcs) — a rotating pincer that herds the player whichever side is faced. Alternating body-blocks with staggered knockback spin the player around the squad centroid; terrain hook: on ledgeNear/lavaNear the mill's outer arc is the herding wheel and knockback finishes over the edge.

## Break condition

Two of three lose LOS >2s. Excluded at ReachClass 'plunge'/'sealed' (15 §3).

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (append order = tie-break).
- Steps call L1–L5 primitives, the movement catalog, and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus` + `StructureProbe` (15-*.md); never rescans in-step.
- Full design: `design/16-strat-expansion.md` (this key) + `design/15-terrain-warfare.md` (mechanics).
