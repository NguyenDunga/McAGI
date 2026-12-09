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

**Volley geometry (burst, per revised 03 L2)**
- Schedule: beats fire one arrow per `volleySpreadTicks` — never two on the
  same release tick (one draw = one arrow; salvo is non-vanilla).
- i-frame spacing: solved flight times land arrivals ≈ `PLAYER_IFRAME_GAP`
  (11t) apart — each arrow lands as the previous damage registers; a beat that
  can't meet the spacing is dropped (i-frame arrivals deal zero damage).
- Arcs: low + high solutions to the same point differ in apex ≥3 blocks;
  both land within tolerance.

**Hit reaction (knockback-reactive aim)**
- Beat 2+ aim includes the friction-decayed `ARROW_KB × (1 − knockbackRes)`
  impulse term; zero impulse ⇒ identical to naive prediction.
- `knockbackRes = 0` ⇒ beat 2 aim measurably differs from naive;
  `knockbackRes = 1` ⇒ converges to naive (graceful degradation).
- `ARROW_KB` + `PLAYER_IFRAME_GAP` regression-locked (constants change fails
  the suite — arena fit re-locks them).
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
