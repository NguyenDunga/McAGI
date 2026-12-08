# baby_zombie_zombie.ts — Strat: Triple — *Pup Pack*

Composition key: `baby_zombie_zombie` · Roles: `['flank','flank']`

## Set play

1. Two babies circle hot with staggered dart-ins (harass + jump-parkour). 2. Swing staggering: one commits a vanilla swing while the other recovers — constant melee presence, no cooldown overlap. 3. Ghosting weaves them through each other's slots; the pair herds the player toward open sky or squad fire lanes.

## Break condition

Both lose LOS >2s.

## Contract notes

- Implements `StratDef` (`_types.ts`); registered in `index.ts` (order = tie-break).
- Steps call L1–L5 primitives and mob helpers only — never entity internals.
- Terrain awareness reads the squad's cached `TerrainBonus`; never rescans in-step.
- Kill switch: `config.strats['baby_zombie_zombie']`. Full design: `design/05-strat-catalog.md`.
