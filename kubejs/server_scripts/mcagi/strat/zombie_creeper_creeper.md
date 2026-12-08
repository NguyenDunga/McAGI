# zombie_creeper_creeper.ts — Strat: Siege — *Sapper Pair*

Composition key: `zombie_creeper_creeper` · Roles: `['shield','demo','demo']`

## Set play

Creeper A primes (40t) and freezes; the zombie is the launcher — melee strike + motion-at-impact hurls it into a breachable wall face: a directed breach. Creeper B primes frozen beyond the expected mouth so wall-blast and fuse overlap on one lane. Funnel step (15 §2 timing law): the moment mouth cells read air, the blast-boosted zombie charges through — the player meets a shield zombie in a doorway made of explosion.

## Break condition

Zombie dies pre-strike, or creeper A dies pre-impact. Devalued on open field (no wall to breach).

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (append order = tie-break).
- Steps call L1–L5 primitives, the movement catalog, and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus` + `StructureProbe` (15-*.md); never rescans in-step.
- Full design: `design/16-strat-expansion.md` (this key) + `design/15-terrain-warfare.md` (mechanics).
