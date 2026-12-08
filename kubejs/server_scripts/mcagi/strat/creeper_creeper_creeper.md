# creeper_creeper_creeper.ts — Strat: Triple — *Fuse Triangle*

Composition key: `creeper_creeper_creeper` · Roles: `['demo','demo','demo']`

## Set play

Zero launchers — pure inert law. Three creepers approach from opposite bearings and prime at staggered fuses (35/45/55t) around the player — a triangle of hissing fuses with no safe bearing. Each detonation doubles as demolition (15 §2), so later fuses gain clearer plunge lines — the fuse ring eats its own cover. Stagger play: commit away from the short fuse, the long one detonates behind.

## Break condition

Any creeper dies pre-prime.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (append order = tie-break).
- Steps call L1–L5 primitives, the movement catalog, and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus` + `StructureProbe` (15-*.md); never rescans in-step.
- Full design: `design/16-strat-expansion.md` (this key) + `design/15-terrain-warfare.md` (mechanics).
