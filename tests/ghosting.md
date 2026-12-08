# ghosting — Drift-Cancel & Formation Suite

Covers the ghosting contract (03 shared contract, 09 §controllers): drift-cancel
math in `movement/core.ts`, formation-hold under simulated teammate push.

## Cases

**Drift-cancel arithmetic**
- Given intended velocity `v_i` and measured teammate-push delta `d`, the write
  is `v_i − d` (clamped after cancel — assert clamp ordering).
- Cancel is per-tick, per-mob; one write per mob per tick still holds.

**Formation geometry under noise**
- Orbit slots (r=2, N spiders): after 100 ticks of simulated random push noise,
  each spider holds angular slot within `slotTolerance` (0.5) — the squad's
  surround geometry is exact, not approximate.
- Lane-block: zombie holds the computed lane point on the player→ally segment
  while a second zombie is pushed through the same cell (ghosting overlap).
- Crossfire angles: two skeletons' fire solutions computed collision-free are
  unaffected by a zombie sliding between them (allies are non-existent in math).

**Enforcement-mode selection**
- Interop-disable available → cancel path inactive (mock flag); unavailable →
  drift-cancel active. Both modes produce identical asserted geometry.
- Unaffiliated mobs: cancel not applied (vanilla collision preserved).
