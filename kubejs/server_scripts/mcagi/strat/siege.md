# siege.md — pure siege helpers (M4.5 WP4)

Spec of `siege.ts` (design/15 §2/§6, design/16). Cases live in
`strat.test.md` M4.5 (module-folder convention: one suite per folder).

## Contract

- `ladderRung(structure, reachCls)` — the anti-camp ladder choice (15 §6):
  breach when a house/tower/pit is blast-soft; plunge when the reach solver
  says fire covers; seal when door cells exist to take away; bait only
  when nothing structural remains. `null` structure ⇒ bait ("no read ⇒
  pressure as usual" — waiting-is-never-a-strat applies to *known*
  structures).
- `faceAim/oppositeFaceAim` — wall-face cell adjacent to the target
  (directed breach / second-lane breach); `null` without a face read —
  callers fall back to body aim, never fire blind.
- `sealCells` — copies `doorCells`; empty ⇒ the seal rung SKIPS (16 test
  law: seal-out skip when doorCells empty).
- `funnelCenter` — wrap/funnel center prefers an open door cell (the fuse
  sits where the player must run — 16 `spider_creeper` upgrade), else the
  target position.

## Consumers

New siege strats (`skeleton_creeper_creeper`, `spider_creeper_creeper`,
`zombie_creeper_creeper`, `enderman_spider`) + the 16 step-upgrades to
`skeleton_creeper` family, `zombie_skeleton`, `full_squad`, solo `creeper`.
All reads come from the cached `TerrainBonus.structure` — never a rescan.