# skeleton_creeper_creeper.ts — Strat: Siege — *Demolition Team*

Composition key: `skeleton_creeper_creeper` · Roles: `['range','demo','demo']`

## Set play

Skeleton pins with suppression volleys (plunge when covered) so pressure keeps the player near the wall being killed. Chain breach (15 §2): creeper A primes at a breachable face and detonates against it; creeper B primes at successive depth/opposite face mid-settle. When mouth cells flip to air (probe-watched), the skeleton takes the plunging lane into the room and the second fuse detonates at the doorway.

## Break condition

Skeleton dies, or both creepers die pre-detonation. Runs at any ReachClass.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (append order = tie-break).
- Steps call L1–L5 primitives, the movement catalog, and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus` + `StructureProbe` (15-*.md); never rescans in-step.
- Full design: `design/16-strat-expansion.md` (this key) + `design/15-terrain-warfare.md` (mechanics).
