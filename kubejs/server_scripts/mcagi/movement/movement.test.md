# movement.test.md — `movement/movement.test.ts` (M4 · WP1)

Spec: `movement.plan.md` + design/09 + the `tests/movement.md` /
`tests/ghosting.md` design suites (folded in here — module-folder convention).
Pure over `mockWorld` (harness); no game imports. Every case maps 1:1 to an
`it(...)`.

## Fixture

`mockWorld` lands in `tests/harness.ts` with this suite: grid probe map over
the counting `fakeProbe`, velocity integrator using `core.ts` drag/gravity
constants, and per-tick teammate-push noise injection. `makeMob`/`makeSquad`/
`resetAll`/`mulberry32` as everywhere.

## Cases

**core — funnel, clamps, timing**

- `applyMotion` cosmetic tier clamps to `maxNudgeSpeed`; burst tier to 2×;
  tech tier (fling 1.2) passes through the L4 clamp — tier asserted per write
  in the trace mock.
- One write per mob per tick: two intents in one phase ⇒ second is dropped or
  merged, never a double write (trace count).
- Drift-cancel arithmetic: intended `v_i` + measured push delta `d` ⇒ write is
  `v_i − d`, clamped **after** the cancel (clamp-order assertion).
- Cancel is per-tick per-mob; unaffiliated mobs get no cancel (vanilla
  collision preserved).
- Drag/gravity compensation: horizontal target reached in the predicted tick
  count under the integrator (constants regression-locked, M0 fit).

**locomotion**

- `chargeAt` straight line converges; `arc` option adds the tangential
  component while closing (orbit-while-approaching — doorway denial).
- `laneSlide`: arrival timing at segment `t`; `t` auto-clamped at both ends
  (<0 / >1); zero-length segment ⇒ no NaN.
- `backpedal`/`dart*` are burst tier (≤2× cap asserted); `dartIn/Out` jitter
  is deterministic under injected `mulberry32`.

**orbit — geometry (the set-play precision)**

- `strafeOrbit`: radius converges to target within tolerance; `dir` sign flip
  reverses direction without a teleport (continuous velocity).
- `holdSlot`: arrival at an assigned wrap slot (r=2) from arbitrary start;
  tangential decays to zero inside `slotTolerance`; two spiders on opposite
  slots never cross-path conflict (ghosting — allies are nonexistent in math).
- `keepRange`: skeleton holds the 10–14 band; `backpedal` fires only below 7.
- `takeHeight`: nearest step ≤1 block up found via `StepMap`; a 2-block face
  is never chosen (stair-hop, not wall).

**parkour — feasibility over synthetic terrain profiles**

- Profiles: 1-block wall · staircase · 3-block drop · 2-high corridor ·
  1-block gap. Each kit entry (`vault`, `stairHop`, `scramble`,
  `dropControl`, `squeezeCheck`) produces a trajectory that clears under the
  integrator — **or the caller receives a failure report. Never a silent
  grind.**
- `gapSqueeze` matrix (hitbox law): baby (0.3×0.975) fits 1-wide *and*
  1-high; spider (1.4×0.9) fits 1-high only; adults fit 1-wide only — a fail
  is reported, never forced.
- `blastBoost`: jump-inside window ≤2t converts the modeled knockback impulse
  into usable height; fuse >2t ⇒ no boost (window closed).
- `stuckBreak` FSM: intent/displacement divergence for `stuckTicks` ⇒ exactly
  one jump + replan + report — no repeated jump spam (state-count assertion).
- Probe budget: full `StepMap` + guard scan ≤40 `blockAt` calls (counting
  fake); budget exhaustion degrades to "no kit move", never throws.

**climb**

- `wallClimb` validates face candidates within 8 (wall present, headroom
  clear, no fluid) before returning the L1 re-lock target; a fluid face or a
  >8 face is rejected.
- Freeze-aware: while watched (player-rotation dot over threshold),
  `wallClimb` returns no intent — the catalog never fights the vanilla
  gaze-freeze.
- Non-spider caller ⇒ refused (spiders-only law, structural).

**pathpolicy**

- `setPolicy`/`restorePolicy` round-trip on lock/dissolve; policy readback is
  per-mob; mixed policies across a squad in one tick are legal.
- Suppression priority: surgery-available flag ⇒ surgery path; unavailable ⇒
  post-write override path, recorded once per mob type for the session.
- Structural: no `NoAI` anywhere (grep the folder); policy writes exist only
  in step `onEnter`/`onExit` paths, never in `run()` (structural test over a
  throwaway strat).

**guards**

- Lava/fire/cactus ahead ⇒ steer/stop for VANILLA and STEERED mobs; drop >3
  ⇒ jump-across when vaultable, else stop at the lip.
- Damage is never guarded: a combat-hazard input (melee/blast ahead) produces
  no guard action — the mob eats it (structural: guards read only terrain
  probes).
- Hazard-herding exemption: committed strat carrying a lavaNear/ledgeNear flag
  ⇒ guard yields (terrain kill is the play).
- MANUAL-policy mobs skip guards entirely (blast-boost zombies stand in the
  blast on purpose).

**ghosting — formation under push noise (tests/ghosting.md folded in)**

- N spiders on orbit slots (r=2): after 100 ticks of seeded push noise each
  holds its angular slot within `slotTolerance` — surround geometry is exact,
  not approximate.
- Lane-block: a zombie holds the computed lane point on the player→ally
  segment while a second zombie is pushed through the same cell (overlap
  legal, geometry held).
- Crossfire angles: two skeletons' fire solutions computed collision-free are
  unaffected by a zombie sliding between them.
- Enforcement-mode selection: interop-disable available (mock flag) ⇒ cancel
  path inactive; unavailable ⇒ drift-cancel active — both modes produce
  identical asserted geometry.