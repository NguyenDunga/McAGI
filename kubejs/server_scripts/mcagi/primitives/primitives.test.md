# primitives.test.md — `primitives/primitives.test.ts`

Spec: `tests/ballistics.md` (solver cases) + `primitives/*.md` behaviors.
Pure functions + harness fixtures only; no game imports. Every case below
maps 1:1 to an `it(...)`; `tests/ballistics.md` non-goals stay non-goals.

## Cases

**solveBallistics / flight model**

- Sim model locked: `simulatePath` of a known `v0` reproduces the documented
  per-tick recurrence (`v.y -= g; v *= drag; p += v`) exactly.
- Flat-ground closed form matches the corrected solve within 1 block @ 20t
  (cross-validation of the two solvers — tests/ballistics case 1).
- Range table: 5/10/15/20/30 blocks, target at y±3 — solved `v` flight
  (sampled via `simulatePath`) lands within `TOL` (1 block).
- Degenerate inputs: `from === to` ⇒ defined zero shot, no NaN; vertical-only
  shot (straight above) solves or returns `null` — never NaN, never throws.
- Unreachable target (beyond T_MAX at any angle) ⇒ `null` (caller degrades).
- Constants regression lock: `ARROW_CONSTS` deep-equals
  `{ gravity: 0.06, drag: 0.99 }` — a constants change fails here until the
  VERIFY #4 telemetry fit re-locks them (by design).
- Deferred (recorded, per VERIFY #4 residue): fit against
  `flightTelemetry()` fixture — fixture does not exist yet (M0 logged reads
  but not per-tick positions); the fixture swaps constants, never solver code.

**Volley geometry (burst)**

- Schedule: beats release one at a time, `fireAt` spacing = `spreadTicks`;
  never two arrows on the same release tick.
- i-frame spacing: solved flight times make `arriveAt` land ≈
  `PLAYER_IFRAME_GAP` (11t) apart — each arrow lands as the previous damage
  registers; a beat that can't meet the spacing is dropped (schedule shrinks);
  all beats dropped ⇒ `null` — caller never fires blind.
- Arcs differ: low vs high solutions to the same point differ in apex ≥ 3
  blocks; both miss ≤ TOL.
- Triple: `postDodgePoint` = arrival + velocity × window (exact vector math);
  `tripleConfidence` false below `predictWindow`, true at/above.

**Hit reaction (knockback-reactive aim)**

- `predictPos` with impulse: predicted position includes the friction-decayed
  `ARROW_KB × (1 − knockbackRes)` term along the shot axis (+ vertical); zero
  impulse ⇒ identical to the naive prediction.
- Beat 2 aim differs from the naive aim when `knockbackRes = 0` (the term is
  live, not decorative — measurable at test distance); beat 2 converges to the
  no-knockback solution at `knockbackRes = 1` (graceful degradation).
- `ARROW_KB` / `PLAYER_IFRAME_GAP` regression lock (same discipline as
  `ARROW_CONSTS` — an accidental change fails here).

**Rotation**

- `lookAngles`: cardinal directions give exact expected yaw/pitch (±0.01°);
  straight-up/down defined (pitch ±90, no NaN).
- Delta batching: `beyondThreshold` false at exactly 2°, true above;
  wrap-around (359° vs 1°) measured as 2°, not 358°.
- Human spread: tiers 1–2 ⇒ ±1.5°, tier 3 ⇒ ±0.75°, tiers 4–5 ⇒ 0;
  `spreadAngles` with seeded `mulberry32` stays within the spread bound and
  is deterministic per seed.

**Motion**

- `clampNudge`: vector over `max` scaled to exactly `max`, direction kept;
  under `max` untouched.
- `strafeOrbitVel`: tangential (perpendicular to radius), magnitude
  `|ω|·r`, sign flips with ω.
- `backpedalVel`: unit direction away from center × speed.
- `jumpVel`: `(0, power, 0)`; default power documented.

**Fling solver**

- Arrival: solved `v` reaches target center within F ticks ±2 under the
  flight model (physics-sim approximation with the locked constants).
- Clamp/fail: reachable targets ⇒ `|v| ≤ 1.2`; unreachable ⇒ `null`
  (never clamp-and-fire-blind).
- Mortar profile: short fuse + high target ⇒ solution exists with high
  `v_y`/low `v_h` and apex above target height.

**Aggro gate**

- `l1Due`: false before `reactionTicks` elapsed, true at/after;
  `lockTarget` issues exactly one `ops.setTarget` with the right uid/id
  (via harness `spyOps`).

## Harness additions this suite uses

`spyOps()` (call recorder implementing `EntityOps`) — added in WP2 with the
seam; primitives tests only need it for `lockTarget`.