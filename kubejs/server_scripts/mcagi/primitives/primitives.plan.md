# primitives.plan.md — L1–L4 (WP1)

**Specs:** `primitives/*.md` (folder), `design/03`, `design/11` (TechKey
contract), `tests/ballistics.md` (case list). **Depends on:** M1 state.
**Blocks:** mobs, strat.

## File split (size rule ≤120 forces it — spec names `arrow.ts` for all L2)

```
primitives/
  _types.ts    — EntityOps port + NULL_OPS + ArrowConsts/Shot types
  aggro.ts     — L1: reaction gate + lock helper (execution = ops.setTarget)
  arrow.ts     — L2: ARROW_CONSTS, simulate/simulatePath/apexOf,
                 solveBallistics (flattenest within tolerance)
  volley.ts     — L2 aim: predictPos, knockbackShift, triple gate
  burst.ts      — L2 schedule: burstPlan, loftedAbove (split from volley.ts
                  by the 120-line rule — same job)
  rotation.ts  — L3: lookAngles, delta batching, human-error spread
  motion.ts    — L4: clampNudge, strafeOrbitVel, backpedalVel, jumpVel,
                 solveFling (launcher-side creeper solver)
```

`fuse.ts` is **M3** — not created here.

## Purity law for this folder

Zero entity access. Every function is a pure planner: Vec3 in, Vec3/angles/
Shot out. The *only* path from a plan to the world is `EntityOps`
(`_types.ts`), injected at `main.ts`. `NULL_OPS` keeps headless tests valid.
`import type` from `state.js` only — no config imports here (gates take
numbers as params; callers read config).

## `_types.ts` — the ops port (the seam)

```ts
interface EntityOps {
    setTarget(mobUid: number, targetPlayerId: Uuid | null): void; // L1
    shootArrow(mobUid: number, from: Vec3, v: Vec3): void;        // L2
    lookAt(mobUid: number, yawDeg: number, pitchDeg: number): void; // L3
    setMotion(mobUid: number, v: Vec3): void;                     // L4
    jump(mobUid: number, power: number): void;                    // L4
}
```

Keyed by uid/id — `main.ts` resolves cached entity refs; pure layers never
hold entity handles. `NULL_OPS` = all five no-ops (test default).

## `arrow.ts` — solver (the math-heavy one)

- `ARROW_CONSTS = { gravity: 0.06, drag: 0.99 }` — **provisional** 1.21
  values; the only version-dependent numbers in the system (with `ARROW_KB`).
  Regression-locked: changing them fails `primitives.test.ts` (VERIFY #4 fit
  swaps the numbers, never the solver).
- `ARROW_KB = { horiz, vert }` — provisional vanilla arrow-hit knockback on a
  player (arena-fitted, regression-locked). `PLAYER_IFRAME_GAP = 11` — the
  vanilla 10t post-damage invulnerability window + 1t landing margin (a rule,
  not a fit — still locked by the suite so an accidental change is loud).
- Flight model (documented + locked): per tick `v.y -= g; v *= drag; p += v`.
- `simulatePath(from, v0, c, ticks): Vec3[]` — per-tick positions (tests +
  apex sampling); `simulate` = last point; `apexOf` = max y.
- `solveAtTime(from, to, T, c): Shot` — no-drag closed form
  (`v_h = d/T`, `v_y = dy/T + ½gT`) then ≤3 feedback-correction passes
  (simulate → err → `v += err·0.8`) — the "2 passes suffice" of design/03.
- `solveBallistics(from, to, c)` = **flattenest** `T ∈ [4..80]` whose solved
  miss ≤ `TOL` (1 block — VERIFY #4 tolerance); degenerate `from ≈ to` ⇒
  zero-velocity shot, never NaN; unreachable ⇒ `null` (caller degrades,
  never fires blind).

## `volley.ts` + `burst.ts` — burst choreography (split by the size rule)

A volley is a **burst, not a salvo** (03 L2, revised twice): arrows release
**one at a time** on consecutive attack cycles, each after its own draw;
arrivals are spaced **one i-frame window apart** so each lands as the previous
damage registers, and beat *k* aims **through the expected knockback** of
beats 1…k−1.

- `burstPlan(from, to, c, kb, count, spreadTicks)` → `BurstShot[] | null`:
  per arrow `{ arc: 'low'|'high'|'post-dodge', fireAt, v, ticks, arriveAt }`.
  First beat = flattenest solve (low) at the naive predicted point; later
  beats re-solve to the **same point, post-knockback** (`predictPos` with the
  `ARROW_KB × (1 − kb)` impulse term, friction-decayed) on different arcs
  (high = `loftedAbove`, apex ≥ low + 3). Arrivals spaced
  `PLAYER_IFRAME_GAP`; a beat whose flight time can't meet the spacing is
  **dropped, never fired blind** (i-frame arrivals deal zero damage —
  all-dropped ⇒ `null`).
- `predictPos(p, ticks, kbImpulse?)` = `pos + v·ticks` (+ friction-decayed
  impulse term when given) — players-map velocity sample in, hit-reactive
  prediction out.
- `postDodgePoint(target, reactionTicks)` — triple's aim: arrival point +
  player velocity × reaction window.
- `tripleConfidence(trackedTicks, predictWindow)` — the M5 adaptation feeds
  `trackedTicks`; M2 wires `false` (never fires blind). Tested, not fired.
- Knockback-resistance source: `PlayerState.knockbackRes` (new M2 field,
  default 0; `main.ts` reads effects/enchants via interop — inert until the
  wiring lands, so M2 behaves as zero-resistance and degrades gracefully).

## `rotation.ts` — L3

- `lookAngles(from, to)` → degrees: `yaw = −atan2(dx, dz)`, pitch from
  `dy/horizontal` (spec formula, design/03 L3).
- `deltaDeg(a, b)` + `beyondThreshold(prev, next, 2°)` — delta batching
  decision only; the last-written-angle cache lives in the *caller*
  (mob/skeleton keeps it per mob) — primitives hold no state.
- `humanSpreadDeg(tier)`: 1.5 / 1.5 / 0.75 / 0 / 0 (spec fixes tiers 1–2 and
  4–5; tier 3 interpolates — recorded here as the settled reading).
  `spreadAngles(angles, spread, rng)` — jitter via injected `mulberry32`.

## `motion.ts` — L4

- `clampNudge(v, max)` — scale to `maxNudgeSpeed` when over (cosmetic law).
- `strafeOrbitVel(pos, center, omega)` — `v = ω × (p − c)` ⇒
  `(ω·dz, 0, −ω·dx)`.
- `backpedalVel(pos, center, speed)` — unit vector away from center × speed.
- `jumpVel(power = 0.42)` — `(0, power, 0)`; on-demand parkour impulse.
- `solveFling(from, to, fuseTicks, c)` — design/03 formulas:
  `v_h = |B−C|/F/dragAvg`, `v_y = (dy + ½gF²)/F`, **clamped ≤ 1.2 b/t or
  `null`** (tests/ballistics: unreachable ⇒ failure, never clamp-and-fire).
  `dragAvg` = mean per-tick drag multiplier over F ticks.

## `aggro.ts` — L1 (thin by design)

- `l1Due(lastTick, tick, reactionTicks)` — the reaction gate as a pure
  predicate (tick.ts already sweeps with this shape; strats reuse it for
  re-injection after vanilla overrides).
- `lockTarget(ops, mob, targetPlayerId)` — `ops.setTarget` + nothing else.
  Cooldowns are **not** owned here (shared contract: `MobState.techCd`).

## Acceptance

- [ ] Size rule green; zero KubeJS imports (grep at review); no config
      imports (params only).
- [ ] Every `tests/ballistics.md` case green or deferred-with-reason
      (`primitives.test.md` records the deferrals: telemetry fit = VERIFY #4
      residue; real-entity behavior = arena).
- [ ] Constants regression lock demonstrated (suite fails on perturbed
      constant — asserted via exported-const snapshot test).