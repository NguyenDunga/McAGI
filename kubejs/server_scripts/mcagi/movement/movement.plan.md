# movement.plan.md — Movement catalog (M4 · WP1)

**Specs:** `design/09` (canon), per-file specs `core.md` … `guards.md` (this
folder), `design/03` L4. **Depends on:** `primitives/motion.ts` (L4), `state`,
`config`. **Blocks:** M4 WP2–WP5 — every strat step declares intent here.

The caller layer for the mob base: strat steps and mob helpers that move a mob
declare intent to this folder; nothing below writes velocity except through
`core.ts` → `primitives/motion.ts`. Same purity shape as the ops seam: **zero
KubeJS imports** — the catalog is pure planning over injected state; `main.ts`
binds the write to the entity in the brain phase (ServerTickEvent post).

## File split (size rule ≤120 forces it; per-file specs already exist)

```
movement/
  _types.ts      — PathPolicy, MovementIntent, ProbeResult, StepMap, ClampTier
  core.ts        — applyMotion/applyJump funnel: clamp tiers, drag/gravity
                   compensation, drift-cancel (ghosting), one-write-per-tick,
                   trace. The ONLY file importing primitives/motion.js.
  locomotion.ts  — chargeAt (arc), retreat, backpedal, laneSlide, dartIn/Out
  orbit.ts       — strafeOrbit, holdSlot, keepRange, peek, takeHeight
  parkour.ts     — probes + vault, stairHop, scramble, dropControl,
                   squeezeCheck, blastBoost, stuckBreak, gapSqueeze, longJump
  climb.ts       — spider-only wallClimb validation (vanilla climb, freeze-aware)
  pathpolicy.ts  — vanilla/steered/manual policies; suppression & restore
  guards.ts      — terrain suicide probes (VANILLA/STEERED only),
                   hazard-herding exemption
```

## Config additions (`config.ts`, lands with this module)

`jumpPower` (0.42) · `stuckTicks` (6) · `obstacleScanDepth` (2) ·
`slotTolerance` (0.5). Knob-tunable per tier via the existing preset merge —
no new fairness semantics (09).

## Laws (09/03 — never violate here)

- **Velocity is law:** no teleports, no position writes, ever.
- **Clamp tier per write:** cosmetic ≤ `maxNudgeSpeed` (0.15) · burst ≤ 2× ·
  tech fling ≤ 1.2 (L4-owned). Caps never apply to vanilla-driven motion.
- **One write per mob per tick**, brain-phase post-tick, then physics
  integrates (VERIFY #8). No mid-tick double writes.
- **Creepers are never moved by this folder** (inert law — flight is launcher
  `flingCreeper` only); **endermen get no pathing control at all** (vanilla
  teleport). Both enforced by import bans + structural tests.
- **Policy is set only in a strat step's `onEnter`/`onExit`** — policy-setting
  inside `run()` is a spec violation (12).
- **Dependency direction:** `movement/*` never imports `strat/` or `mobs/`;
  it reads `state`/`config`/`primitives` only.
- **Probe budget:** one probe pass per mob per phase; ≤40 `blockAt` probes per
  full scan (shared by `parkour.ts` + `guards.ts`), cached per strat-step run,
  never rescanned mid-step (08 law, counting-fake asserted).
- **Physics facts are law:** jump ceiling ≈ 1.10 blocks — never design a
  2-block jump; banned kit: scripted bunny-hop / strafe-accel (reads as
  speed-hack); the 09 hitbox matrix decides every squeeze.

## Policy enforcement (settled — 18 §1 amendment)

**Post-write override is primary:** the brain's post-tick phase writes intended
velocity after goal selectors compute (VERIFY #8). Goal surgery rides the
**NeoForge-public** `goalSelector` field (access transformer; VERIFY #9) as an
opportunistic upgrade, never the base path. Fallback detection records once
per mob type for the session. **`NoAI` is banned** — it kills attacks and
aggro with the movement. STEERED blends lateral velocity on top of the goal's
heading via the same write.

## Per-file contract (headline exports)

- `core.ts` — `applyMotion(mob, v, tier)`, `applyJump(mob, power?)`,
  drift-cancel helper (subtract teammate-push delta, clamp **after** cancel),
  drag/gravity compensation constants (fitted once, M0 telemetry — same
  discipline as the ballistics fit).
- `locomotion.ts` — cosmetic tier by default; `backpedal`/`dart*` burst tier
  (≤2×) so MANUAL mobs keep up with sprinting players; hazards along the path
  are the caller's problem in MANUAL, guards own VANILLA/STEERED.
- `orbit.ts` — all MANUAL-policy geometry; ghosting: ally hitboxes treated as
  nonexistent (overlapping slots legal — anvil pair, weave-through decoys);
  freeze-awareness: spider callers check watched-state before any push.
- `parkour.ts` — detection probe-based and cheap; action is *timing*, never
  teleport; every failure reported upward (`false`/reason) — the kit never
  silently re-routes.
- `climb.ts` — validates perch/face candidates (wall present, headroom, no
  fluid) within 8 blocks **before** the L1 re-lock; never issues movement
  intent while gaze-frozen (player-rotation dot product).
- `pathpolicy.ts` — `setPolicy`/`restorePolicy` on lock/dissolve transitions;
  `goalVelocity(mob)` for the STEERED blend; attack goals always stay (L1
  needs vanilla swings/leaps).
- `guards.ts` — probes the next 2 blocks along heading: lava/fire/cactus →
  steer or stop; drop >3 → vault-across or stop at the lip; water → route
  around unless terrain bonus wants it. **Damage is never guarded** — guards
  prevent dumb (terrain) deaths, never spectacle (combat) deaths; herding
  strats exempt by design; MANUAL skips guards entirely.

## Harness (lands with this module)

`tests/harness.ts` gains `mockWorld` — grid probe map (reuses `fakeProbe`),
velocity integrator with the `core.ts` drag/gravity constants, and push-noise
injection (the ghosting suite's input). Lands with the first
`movement.test.ts` case; the `tests/movement.md` + `tests/ghosting.md` design
cases fold into `movement.test.md` (module-folder convention).

## Acceptance

- [ ] Zero KubeJS imports; zero imports from `strat/` or `mobs/`.
- [ ] Every write funnels through `core.applyMotion` — grep:
      `primitives/motion.js` imported by `core.ts` only; no velocity-returning
      exports reachable for creeper/enderman callers.
- [ ] Clamp tier asserted per write via the trace (cosmetic/burst/tech).
- [ ] Policy transitions provable only from `onEnter`/`onExit` (structural test).
- [ ] Probe budget ≤40/scan provable by counting fake; exhaustion degrades,
      never throws (14 fail-open).
- [ ] ≤120 lines/file, ≤60 lines/function.