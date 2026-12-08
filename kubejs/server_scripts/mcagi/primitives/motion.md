# motion.ts — L4: Motion & fling solver

Velocity control: natural movement nudges, orbit geometry, on-demand jumps, and
the creeper fling solver.

> **Full movement design (caller catalog: parkour, strafe, climb, flight,
> controllers) lives in `design/09-movement.md`, implemented by the
> `movement/` module** (`kubejs/server_scripts/mcagi/movement/`) — this module
> is the raw-write base the catalog builds on; strat steps and mob helpers call
> the catalog, never these writes directly.

## Exports

- `setMotion(mob, v)` — clamped to `config.maxNudgeSpeed` (0.15 b/t) unless a
  busy-tech exempts it. Cosmetic movement (strafe, body-block slide, wrap
  orbit) stays smooth and physical, never teleporty.
- `strafeOrbit(mob, center, radius, omega)` — tangential velocity
  `v = ω × (p − c)`; the building block of wrap slots, keep-range circles, and
  funnel orbits.
- `jump(mob, power?)` — vertical impulse on demand. Every mob can jump:
  parkour over terrain (vault 1-block obstacles, stair-hop, chase climbers)
  instead of pathing around it. One velocity write; cheap.
- `flingCreeper(creeper, targetPos, fuseTicks)` — **launcher-side** solver for
  launch/airburst strats. The *striking mob* hits the primed creeper and
  motion-at-impact launches it, so the launch reads as vanilla knockback:
  `v_h = |B−C|/F/dragAvg`, `v_y = (h + ½·g·F²)/F`, clamped ≤1.2 b/t (howitzer
  shove, not glitch). Unit-tested like L2.

## Laws

- **Creeper exemption:** L4 never *walks* a creeper — only a striker's
  motion-at-impact via `flingCreeper` may ever move one.
- A creeper in flight carries `busy = true` until landing/explode so
  choreography doesn't fight physics.