# orbit.ts — Orbital & positional geometry

The set-play geometry: orbits, slots, range bands, height. This is where
choreography precision lives — all MANUAL-policy work.

## Callers

| Function | Behavior | Users |
|---|---|---|
| `strafeOrbit(mob, center, radius, omega, dir)` | tangential velocity `v = ω × (p − c)`, dir ±1; holds radius with radial error damped | wrap orbits (spider r=2), funnel circles, crossfire repositioning |
| `holdSlot(mob, point, tol)` | orbit → arrival: tangential decays to zero inside `tol` (`config.slotTolerance`, default 0.5 b) | orbit slots — spider wrap, anvil stagger ±90°, decoy jitter anchors |
| `keepRange(mob, target, min, max)` | band controller: orbit when inside band, `backpedal` impulse below `min`, close above `max` | skeleton anchor (10–14), funnel standoff |
| `peek(mob, anchor, outDist, windowTicks)` | strafe out from behind `anchor` cover → hold exposed ≤ `windowTicks` → snap back (10: duel geometry) | skeleton jiggle-peek vs bow players |
| `takeHeight(mob, opts)` | nearest step ≤1 block up via `StepMap` (stair-hop, not wall), climb to prefer-y+2 edge | skeleton height, everyone escaping ground, post-wall re-angles |

## Rules

- Ghosting: slot/lane/angle math treats ally hitboxes as nonexistent —
  overlapping slots are legal and expected (anvil pair, weave-through decoys).
- `StepMap` comes from `parkour.ts` probes; cached per strat step run, never
  rescanned mid-step.
- Freeze-awareness: callers for spiders must check watched-state (L3 dot
  product) — orbit never fights the vanilla gaze-freeze.