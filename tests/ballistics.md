# ballistics — L2/L4 Solver Suite

Covers `primitives/arrow.ts` (`solveBallistics`, volley geometry) and the fling
solver in `primitives/motion.ts`. Both are pure functions — no mocks needed
beyond the telemetry fixture.

## Cases

**solveBallistics**
- Flat-ground closed form matches the iterative solve within 1 block @ 20t
  (cross-validation of the two solvers).
- Range table: 5/10/15/20/30 blocks, target at y±3 — solution `v` produces a
  flight whose sampled positions land within tolerance.
- Fit against `flightTelemetry()` (VERIFY #4 fixture): recorded per-tick arrow
  positions reproduced within 1 block; constants regression-locked (a constants
  change fails this suite — they are the only version-dependent numbers).
- Degenerate inputs: from === to; target straight above/below; distance 0 —
  defined behavior, no NaN leaks.

**Volley geometry**
- Double: high + low solutions to the same point differ in apex ≥3 blocks and
  arrive within ~2t of each other at equal horizontal distance.
- Triple: post-dodge target point = double-arrival point + player velocity ×
  reaction window; confidence gate (< `predictWindow`) degrades to double.

**Fling solver**
- Arrival: solved `v` reaches target center within F ticks ±2 (physics-sim
  approximation using fitted drag/gravity constants).
- Clamp: |v| ≤ 1.2 b/t for all reachable targets; unreachable → solver reports
  failure (caller degrades, 03), never clamps-and-fires-blind.
- Mortar profile (05 `skeleton_zombie_creeper`): high-v_y/low-v_h solution exists
  and peaks above target height.

## Non-goals

Real arrow entity behavior, knockback, crit chips — arena/VERIFY territory.
