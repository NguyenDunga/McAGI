# arrow.ts — L2: Ballistic arrows

Solver-aimed arrows at predicted player positions. The most math-heavy
primitive; the solver is a pure function unit-tested in vitest.

## Exports

- `solveBallistics(from, to, constants) → { v: Vec3, ticks }` — pure; iterative
  2-pass solve of `P(t) = pos + v·t + ½·g·t²` minimizing miss. Constants fitted
  once in M0 against 100 logged test-arrow flights (the only version-dependent
  numbers in the system); fallback closed form for flat ground.
- `shootAt(mob, target, opts)` — spawn arrow at mob eye height, owner = mob
  (vanilla arrow behavior), exact trajectory via `shootFromRotation` /
  `setDeltaMovement`.
- `volley(mob, target, pattern)` — **double** (default): two solved trajectories
  to the *same* predicted point — steepest (high) + flattest (low), arriving
  within ~2t for two-axis dodge pressure. **Triple**: adds the post-dodge arrow,
  gated on the continuous tracking window ≥ `config.predictWindow`; short
  confidence degrades to double, never fires blind.

## Choreography contract

`lookAt(target)` ≥1 tick before firing so the draw animation sells the aim;
vanilla skeleton-shoot sound stays as the tell. Cooldown gates **per volley**
(`40 · cooldownMult` ticks), not per arrow.

Player prediction source: per-tick velocity sampled into the `players` map.