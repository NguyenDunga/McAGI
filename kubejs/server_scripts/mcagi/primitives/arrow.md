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
- `volley(mob, target, pattern)` — **burst fire, never a salvo**: arrows leave
  one at a time on consecutive attack cycles (`volleySpreadTicks`, default 4t),
  each after its own draw. **double** (default): two arrows to the *same*
  predicted point on different arcs — flattest (**low**) first, steepest
  (**high**) second — arrivals spaced one i-frame window (`PLAYER_IFRAME_GAP`,
  11t) apart so each lands as the previous damage registers; beat 2 aims
  **through beat 1's expected knockback** (`ARROW_KB × (1 − knockbackRes)`).
  Beats that can't meet the gap are dropped — arrows landing inside i-frames
  deal zero damage and are never wasted. **Triple**: adds the post-dodge arrow,
  gated on the continuous tracking window ≥ `config.predictWindow`; short
  confidence degrades to double, never fires blind.

## Choreography contract

`lookAt(target)` ≥1 tick before firing so the draw animation sells the aim;
vanilla skeleton-shoot sound stays as the tell — one per arrow. Cooldown gates
**per burst** (`40 · cooldownMult` ticks), not per arrow.

Player prediction source: per-tick velocity sampled into the `players` map.