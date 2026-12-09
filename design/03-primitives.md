# 03 — Primitives (L1–L5)

The five levers all "AI" is built from. Each is a typed TS module in
`primitives/`, a thin wrapper over KubeJS/Java APIs. Strat and mob modules never
touch entity internals directly — only through these.

| # | Module | Gives us |
|---|--------|----------|
| L1 | `aggro.ts` | force any mob to target any entity — native pathing & swings |
| L2 | `arrow.ts` | solver-aimed arrows at predicted positions |
| L3 | `rotation.ts` | aim/facing control |
| L4 | `motion.ts` | natural velocity movement + fling solver |
| L5 | `fuse.ts` | remote detonation + charged blasts |

---

## L1 — Forced targeting (`aggro.ts` → `forceTarget(mob, target)`)

```ts
export function forceTarget(mob: MobState, target: ServerEntity): void {
  (mob.entity as Monster).setTarget(target);   // via ProbeJS typings / Java interop
}
```

- Works cross-species: a zombie will chase a creeper; a skeleton can be pointed
  at anything — this is what makes teammate-launch and skeleton-strikes-creeper
  strats physically possible.
- **Reaction-latency gate:** strats call `forceTarget` through a wrapper that
  skips the call unless `squad.reactionGate` elapsed (config `reactionTicks`,
  tier 1 = sluggish notices, tier 5 = instant).
- No side effects on vanilla hurt memory (no hurt flash, no knockback, no
  thorns interaction — the old `damage 0` hack's problems don't exist here).
- Vanilla overrides: if the mob re-targets on its own (player punched it), we
  simply re-inject on the next L1 pass — the plan wins within reaction latency.
- **Per-mob pins (19):** L1 is a per-mob call — the engagement map may point
  different squad members at different players of the same group. "One target
  per squad" stays true for *geometry*: the focus anchors every set play;
  pins only spread melee/flank pressure.

## L2 — Ballistic arrows (`arrow.ts`)

```ts
export function shootAt(mob: MobState, target: PlayerState, opts: { spreadDeg?: number }): void {
  const flight = solveBallistics(mob.pos, target.predictedPos(target.vel), arrowConstants);
  const arrow = spawnArrow(mob.entity.level, mob.pos.offset(0, 1.4, 0));
  arrow.setOwner(mob.entity);            // owner = skeleton: arrows behave vanilla
  arrow.shootFromRotation / setDeltaMovement(flight.v);   // exact trajectory
}
```

**Prediction:** player velocity sampled per tick (`players` map position delta).
**Prediction is hit-reactive:** a hit arrow knocks the player (vanilla bow
knockback), so any beat fired after a hit predicts the position **including
the expected knockback impulse** — `ARROW_KB` constants (provisional, arena-
fitted + regression-locked like `ARROW_CONSTS`) scaled by the player's
knockback resistance (`PlayerState.knockbackRes`, read via interop from
effects/enchants; 0 default). Impulse decays with player friction; the model
degrades gracefully — observed hits can refine it later (adaptation, 10), but
the solver never *depends* on observation. Flight time solved iteratively
(2 passes suffice):

```
P(t) = pos + v·t + ½·g·t²      // solve t s.t. |P(t) − arrowRange(t)| minimized
```

**Solver:** pure function `solveBallistics(from, to, constants) → { v: Vec3, ticks: n }`,
**unit-tested in vitest** against flight telemetry logged in M0 (fire 100 test
arrows, record per-tick positions, fit drag/gravity constants once — the only
version-dependent number in the whole system). Fallback closed form for flat
ground: `v_h ≈ sqrt(dist·k)`, `v_y` compensating drop — refined by one
simulation pass at runtime is unnecessary if the table fits.

**Choreography contract:** call `rotation.lookAt(target)` ≥1 tick before
`shootAt` so the draw animation sells the aim; `playsound` skeleton-shoot cue
stays vanilla (free tell). Cooldown gate: 1 arrow per `40·cooldownMult` ticks.

**Multi-arrow volleys — burst fire (general skeleton capability — every strat gets it free):**

```ts
export function volleyPlan(mob: MobState, target: PlayerState, pattern: 'double'|'triple'): BurstShot[]
```

A volley is a **burst, not a salvo**: arrows leave **one at a time, back to
back on consecutive attack cycles**, each after its own full draw cycle — the
vanilla draw sound is the tell of *every* arrow. Simultaneous release from one
skeleton reads as a cheat and violates "vanilla-looking"; staggered rapid fire
reads as a skeleton with a hot hand.

- **Burst schedule** — computed up front (`burstPlan`): every arrow solves to
  the *same* predicted point but with a **different arc** — first the flattest,
  fastest (**low**), then the steepest viable (**high**); a triple's third
  arrow targets the *post-dodge* point. Release spacing =
  `volleySpreadTicks` (default 4t — one attack cycle).
- **Hit-reactive aim** — beat *k* is aimed at the predicted position
  **after the expected knockback from beats 1…k−1** (the model above): without
  it, arrow 2 aims where the player *was* when arrow 1 connected and whiffs
  off the knockback. `ARROW_KB × (1 − knockbackRes)` along the shot axis, plus
  the vanilla vertical component; friction-decayed.
- **i-frame spacing** — a damaged player is invulnerable 10 ticks (vanilla),
  so arrows arriving within the window deal **zero** damage. Arrivals are
  therefore spaced `PLAYER_IFRAME_GAP` (11t) apart: each arrow lands just as
  the previous damage registers — chip damage **back-to-back with no recovery
  gap**, and dodging one does not cover the next. A beat whose flight time
  can't meet the gap is **dropped, never fired blind** (arrows landing in
  i-frames are wasted arrows).
- **Triple** — gated on prediction confidence: the continuous tracking window
  (LOS + velocity history in the `players` map) ≥ `predictWindow` ticks
  (config, 02-*.md). The third arrow targets the *post-dodge* point — where
  the player lands after reacting to the first two. Confidence short →
  degrade to double, never fire blind.
- Cooldown gates **per burst**, not per arrow (1 burst per
  `40·cooldownMult` ticks). Sync bonus (04-*.md) counts volley members.
- Choreography contract applies **per arrow** (lookAt ≥1t before each shot;
  each shot carries its own draw sound).
- **In-flight state** lives in the mob layer, keyed per skeleton; a strat
  break drops the burst's remaining arrows — staggered singles are already the
  named strike fallback (18 §2), so an interrupted burst degrades to ordinary
  single-shot fire, never a partial cheat.

## L3 — Rotation (`rotation.ts` → `lookAt(mob, point)`)

- Wraps `entity.lookAt` / `setYRot/setXRot` (yaw = `-atan2(dx,dz)`, pitch from
  `dy/horizontal`).
- **Delta batching:** only write when rotation delta > 2° (client-sync field;
  avoid per-tick spam). Human-error spread ±1.5° at tiers 1–2, exact at 4–5.

## L4 — Motion (`motion.ts`)

```ts
export function setMotion(mob: MobState, v: Vec3): void   // clamped to maxNudgeSpeed unless busy-tech
export function strafeOrbit(mob, center, radius, omega)   // v = ω × (p − c), tangential
export function jump(mob: MobState, power?: number): void // vertical impulse, on demand
export function flingCreeper(creeper: MobState, targetPos: Vec3, fuseTicks: number): Vec3 // launcher-side; solver below
```

**Jump on demand:** every mob can jump — a vertical-impulse primitive for
parkour (vault 1-block obstacles, stair-hop, scramble scree, chase a climbing
player). Squad choreography uses it instead of pathing around terrain, so
chases and orbit re-acquisition read as athletic, not stuck. Cheap: one
velocity write.

**Fling solver** (launcher-side choreography — `launch`/`airburst` strats): the
*striking mob* hits the primed creeper and motion-at-impact launches it, so the
launch reads as vanilla knockback, not telekinesis. Given start C, desired blast
center B, fuse F ticks, entity physics (gravity/drag from typings-verified
constants):

```
v_h = |B−C| / F / dragAvg          // horizontal to arrive at F
v_y = (h_target + ½·g·F²) / F      // arc compensation
clamp |v| ≤ 1.2 b/t                // howitzer shove, not glitch
```

Unit-tested like L2. A creeper in flight gets `busy = true` until
landing/explode so choreography doesn't fight physics.

**Speed caps:** cosmetic movement (strafe, body-block slide, wrap orbit) clamped
to `config.maxNudgeSpeed` (0.15 b/t) — smooth, physical, never teleporty.

**Creeper exemption:** L4 never *walks* a creeper; only `flingCreeper`
(motion-at-impact from a striking mob's choreography) may ever move one.

## L5 — Fuse (`fuse.ts`)

```ts
export function prime(creeper: MobState, ticks: number): void  // fuse field write (name from typings)
export function charge(creeper: MobState): void                // setCharged(true); tier ≥4 gate
```

- Priming is the trigger event for launcher-side fling solves (fuse starts at
  prime time; solver uses remaining fuse).
- **Inert ammunition is law:** a creeper never executes movement tech — it is
  100% vanilla-stationary before, during, and after the fuse (hiss + flash
  freeze kept in full). Any motion on a creeper is applied by *another mob's*
  action: a strike or arrow hit plus motion-at-impact (L4 `flingCreeper`),
  reading as vanilla knockback launch. The freeze doubles as a strat anchor:
  with no squad pressure the player walks away from a stationary fuse, so
  launch/trapdoor strats pair the primed creeper with L1 attackers holding the
  player beside it.
- **Blast boost:** explosion knockback on mobs is vanilla, so a creeper blast
  is also a vertical *boost pad* for allies — squad steps may time a mob's jump
  into a friendly blast for height repositioning (e.g. reach a ledge, leap
  down onto the player). No charged-creeper requirement; any detonation works.
- Charged only at tier ≥ 4 (preset flag) — blast radius scales, spectacle scales.
- **API resolution (18 §2):** fuse control rides the vanilla swell API —
  `prime` = `setSwellDir(1)`, `defuse` = `setSwellDir(0)` (new: abortable fuse,
  a legitimate feint under 15 §8), detonation = vanilla fuse expiry (default
  30t), awareness = `ExplosionKubeEvent`. Custom fuse lengths and `charge` ride
  the **NBT route** (`Fuse`/`ExplosionRadius`/`powered` via `mergeNbt` — script
  reflection is blocked, 18 §1 amendment) with named fallbacks:
  choreography-staggered strikes and blast-boost spectacle.
- `mobGriefing` respected automatically (we assume defaults; griefing-off
  servers simply lose line-clear/trapdoor value — strats rescore around it via
  `coverInLane`/`lavaNear` bonuses reading actual breakability).

---

## Shared contract

- All primitives are **pure of strategy**: they move/aim/detonate, they never
  decide *why*. Decisions live in `strat/` and `brain.ts`.
- All cooldowns flow through `MobState.techCd` keyed by tech name — no primitive
  contains its own cooldown logic.
- **Squad ghosting (no teammate push):** once a mob is squad-affiliated it no
  longer pushes or is pushed by teammates' hitboxes — solver and angle math
  always treats ally hitboxes as nonexistent (orbit slots, lane blocks, and
  crossfire angles are computed collision-free). Enforcement: **drift-cancel is primary** — each tick the brain subtracts
  teammate-push position deltas from the mob's intended velocity, so squads
  hold formation geometry exactly. (No entity-level collision-disable exists in
  MC 1.21.1 — verified in `18-gap-resolutions.md`; the interop-disable branch is
  deleted. Team `collisionRule` is a candidate upgrade — pending `v06` probe;
  mob team-membership mechanics unproven.) Unaffiliated mobs collide normally
  (vanilla).
- Every primitive logs a one-line trace when `config.dump` verbose mode is on
  (M5 telemetry + debugging).