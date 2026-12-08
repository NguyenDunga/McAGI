# 09 — Movement (Full Catalog)

Owns *every* way a mob moves or repositions: parkour, strafe, orbit, climb,
charge, retreat, flight, and the safety controllers under all of them. This is
the **caller layer for the mob base** — strat steps and mob helpers never write
velocity themselves; they declare intent to the movement catalog, which lives
in `primitives/motion.ts` (L4) and nothing else. Full spec extends 03-*.md L4;
where they overlap, this doc wins on movement detail.

## Philosophy

- **Velocity is law.** No teleports, no pathing magic, no position writes.
  Every motion is a velocity write, a jump impulse, or vanilla physics doing
  its thing. A player watching sees vanilla mobs moving, never glitching.
- **Athletic over routed.** Every mob can jump on demand — squads vault and
  hop over terrain instead of pathing around it. Chases read as parkour, not
  pathfinding lag.
- **Never fight vanilla physics.** Spiders climb with the vanilla climb,
  endermen reposition with the vanilla teleport, melee damage is the vanilla
  swing. The catalog assists; it never replaces.
- **Ghosting everywhere.** All geometry math (orbit slots, lane points, crossfire
  angles) treats ally hitboxes as nonexistent; drift-cancel holds the fiction.

## Layering

```
strat steps + mob helpers        ← callers: declare intent ("hold r=2 slot 3")
movement catalog (motion.ts)     ← solvers/controllers: compute the velocity
setMotion / jump / fling         ← raw L4 writes (clamped, traced)
KubeJS entity API + vanilla physics
```

One-directional: callers never bypass the catalog; the catalog never decides
*why* (strategy purity, 03 shared contract).

## Vanilla pathfinding — the competition problem

`setTarget` (L1) doesn't just aim a mob — it engages the vanilla goal
selectors, whose MoveTo/Navigation goals path the mob *straight at the target*
through whatever terrain. That conflicts with this mod three ways:

1. **Geometry** — a zombie body-blocking a shot line must slide to a lane
   point, not beeline; a skeleton in `keepRange` must orbit, not charge. A
   vanilla goal overwriting our velocity mid-tick ruins choreography.
2. **Suicide paths** — vanilla navigation walks into lava, off ledges, into
   fire. A dead squad is a weak squad (composition only shrinks, no
   recruiting), and a squad that dies to terrain reads as dumb, not unfair.
3. **Tell control** — a beeline chase is the *most* vanilla tell there is;
   fine for pressure strats, wrong for set plays that must read choreographed.

### Three path policies (per mob, per phase)

| Policy | Who drives movement | Used for |
|---|---|---|
| **VANILLA** | goal selectors + vanilla navigation; catalog idle | free-form approach & re-engagement: solo `zombie` charge, creeper approach to prime, re-acquisition after regroup, baby sprint chase |
| **STEERED** | vanilla path provides heading; catalog blends lateral corrections (lane offset, orbit blend) each tick | approach legs that must curve: arc `chargeAt` (doorway denial), funnel-mouth steering, hazard-edge herding |
| **MANUAL** | catalog only; vanilla movement goals suppressed | everything geometric: `laneSlide`, `holdSlot`, `strafeOrbit`, `keepRange`, `dartIn/Out`, fling choreography, parkour kits |

Policy is declared per strat step (a step names its policy) with a per-mob
default for free-form phases. A squad can mix policies across members in the
same tick — the zombie MANUAL-slides its lane while a second zombie runs
VANILLA pressure.

### Suppression mechanics (MANUAL)

Goal selectors fight us for the velocity field, so MANUAL needs the goal's
write out of the way — in priority order:

1. **Goal-selector surgery (interop)** — at squad lock, strip/disable the
   movement goals (MoveTo/LeapAtTarget/Float equivalents) from the affected
   mob's goal selector via `Java.loadClass` interop; restore on dissolve.
   Attack goals stay (L1 needs vanilla swings/leaps).
2. **Post-write override (fallback)** — if surgery isn't exposed, the brain's
   post-tick phase writes the intended velocity *after* goal selectors compute,
   so our write is what physics integrates that tick. Requires the write-order
   proof below (VERIFY #8).
3. **Never `NoAI`** — it kills attacks and aggro with the movement; unusable.

> Resolution (18 §1, amended 2026-12-08): the post-write override is
> **primary** — goal surgery rides the **NeoForge-public** `goalSelector`
> field (access transformer L206–207; M0 VERIFY #9); script reflection is
> blocked (18 §1 amendment) and was never needed here; fallback detection
> records per mob type as before.

STEERED works on the same fallback write: goal computes heading, catalog adds
lateral velocity on top before integration.

### Self-preservation guards (VANILLA/STEERED only)

Unfair is the goal, but *suicide* isn't. In VANILLA/STEERED modes the mob
probes its next 2 blocks (shared probe budget, 09 terrain rules):

- lava / fire / cactus directly ahead → lateral steer around, or stop and
  re-face (never walk in);
- drop >3 ahead → jump-across if vaultable, else stop at the lip;
- **damage is not guarded** — blast knockback, melee counters, projectile
  chip: mob eats it, squad keeps pressure. Guards prevent *terrain* death
  (dumb), never *combat* death (spectacle).
- Hazard herding is exempt by design: when scoring already picked a
  `lavaNear`/`ledgeNear` strat, the guard yields to the steer-toward-hazard
  choreography — the terrain kill *is* the play.

### Per-mob default policies

| Mob | Free-form default | Choreography |
|---|---|---|
| zombie | VANILLA charge | MANUAL lane/slide; STEERED arc approaches |
| skeleton | MANUAL `keepRange` (vanilla beeline breaks the band) | MANUAL orbit/height |
| creeper | VANILLA approach (frozen after prime regardless) | never MANUAL pre-prime (inert rule) |
| spider | VANILLA climb/leap | MANUAL orbit slots only (small nudges) |
| enderman | vanilla teleport/aggro — no pathing control at all | n/a |
| baby zombie | VANILLA sprint chase | MANUAL darts/decoy jitter |

### Interaction with caps

The 0.15 cosmetic cap sits *below* vanilla walk speed (zombie ≈0.23) — MANUAL
nudges are deliberately slower/smoother than a vanilla chase. Burst allowance
(≤2× cap) exists so MANUAL mobs can keep up with a sprinting player; STEERED
inherits vanilla heading speed. Caps never apply to vanilla-driven motion.

### VERIFY additions (M0)

- **#8 Write order**: confirm post-tick `setDeltaMovement` (ServerTickEvent
  post) is the velocity vanilla physics integrates that tick, and that goal
  selectors don't recompute after it — decides fallback (2) viability.
- **#9 Goal surgery**: find the KubeJS/interop handle on `goalSelector` for a
  spawned zombie; disable MoveTo, confirm the mob still attacks and turns but
  the catalog fully owns translation.

## Raw writes (L4 base — already settled in 03)

| Write | Rule |
|---|---|
| `setMotion(mob, v)` | clamped to `config.maxNudgeSpeed` unless a busy-tech exempts it |
| `jump(mob, power?)` | vertical impulse, on demand, every non-creeper mob |
| `flingCreeper(creeper, targetPos, fuseTicks)` | launcher-side solver, ≤1.2 b/t, `busy` lock in flight |

## Movement catalog (the callers)

### Ground locomotion

| Caller | What it does | Users |
|---|---|---|
| `chargeAt(mob, point, opts?)` | direct approach; `arc: {center, r}` option orbits the point while closing (denies doorway camping) | zombie solo, baby raid |
| `retreat(mob, from, ticks)` | back away at half speed, facing target (kiting look) | low-tier reposition |
| `backpedal(mob, from, power)` | one-shot impulse away (skeleton at <7 blocks) | skeleton, zombie peel |
| `laneSlide(mob, from, to, t)` | slide to point `t` on segment `from→to` (body-block / arrow intercept); `t` auto-clamped | zombie shield, interceptArrow |
| `dartIn / dartOut(mob, target)` | burst to melee range, then burst out of the counter-swing window; small random lateral jitter each dart | baby raider harass |

### Orbital / positional geometry

| Caller | What it does | Users |
|---|---|---|
| `strafeOrbit(mob, center, radius, omega, dir)` | tangential velocity `v = ω × (p − c)`; hold or reverse direction | wrap orbits, funnel circles, keep-range |
| `holdSlot(mob, point, tol)` | orbit → arrival: tangential decays to zero inside `tol` (default 0.5 b), radial error damped | orbit slots (spider wrap r=2, anvil stagger ±90°) |
| `keepRange(mob, target, min, max)` | band controller: orbit when inside band, backpedal impulse below `min`, close above `max` | skeleton anchor (10–14) |
| `takeHeight(mob, opts)` | find nearest step ≤1 block up (stair-hop, not wall), climb to prefer-y+2 edge; probes a local step map, cached per run | skeleton height, everyone escaping ground |

### Parkour kit (traversal)

Detection is probe-based (`blockAt` spot checks, ≤2 blocks ahead, one probe per
mob per phase — budgeted). Action = timing, never teleport:

| Move | Trigger | Action |
|---|---|---|
| `vault` | obstacle 1 block high, dist ≤0.6 | `jump(power)` at the takeoff window, horizontal velocity preserved |
| `stairHop` | ascent ≤1 block | walk-jump cadence; no extra impulse |
| `scramble` | slope/scree (staircase of ≤1 steps) | continuous `chargeAt` + hop cadence; speed cap still applies |
| `dropControl` | drop ahead ≤3 blocks | run off; ≥3 → cut horizontal velocity at the lip (landing clamp) |
| `squeezeCheck` | headroom <1.8 above intent vector | abort this route, report to caller (no crouch hacks) |
| `blastBoost` | friendly detonation, fuse ≤2t | jump *into* the blast — vanilla knockback becomes a vertical boost pad; timing window verified in-game |
| `stuckBreak` | intended vs actual displacement <0.05 b/t for 6 ticks | one `jump` + lateral jitter; still stuck → one replan through the catalog; still stuck → report failure to caller (never grind) |
| `gapSqueeze` | 1-block-wide/tall gap on the route | probe gap width/height vs the mob's hitbox (table below); route the baby through what adults can't, adults through 1-wide gaps, never force a fail |
| `longJump` | gap/wall-to-wall ≤ reach | `chargeAt` at full burst + `vault` at the lip — reach = speed × airtime; a speed stat, never a scripted boost |

### Climb

- **Spiders only.** The vanilla wall-climb is used *as-is*: `wallClimb` validates
  perch/face candidates within 8 blocks before committing an L1 re-lock, and
  never L4-pushes while the spider is gaze-frozen (watched-state = player-rotation
  dot product). The catalog assists placement; physics stays vanilla.
- **Everyone else:** no wall climbing. Failed wall → parkour route around it,
  or report to the caller. (No ledge-grab hacks — that stops reading vanilla.)

### Modern parkour techniques — feasibility check

Every technique the player parkour community uses, checked against vanilla mob
physics. Two hard facts frame everything:

- **Jump ceiling ≈ 1.10 blocks** for all mobs (v₀ = 0.42, g = 0.08/t →
  v₀²/2g). **1-block vault: yes. 2-block jump: never.** A 2-block obstacle is
  stairs/ramp, an enderman route, or a blast boost — never a kit jump.
- **Hitboxes decide squeezes:** adult melee 0.6×1.95 · baby 0.3×0.975 ·
  skeleton 0.6×1.99 · creeper 0.6×1.7 · spider 1.4×0.9 · enderman 0.6×2.9.

| # | Technique | Verdict | Who / how |
|---|---|---|---|
| 1 | Block jump / 1-block ledge vault | ✓ kit | zombie, baby, skeleton, spider (`vault`) |
| 2 | Diagonal / corner cut | ✓ kit | same — lateral velocity mid-jump |
| 3 | Stair-hop cadence | ✓ kit | same (`stairHop`/`scramble`) |
| 4 | Sprint long jump / ledge leap | ✓ partial | reach = speed × airtime: baby (0.45 speed) gets ~2× adult reach; others modest (`longJump`) |
| 5 | Bunny hop / tap-jump strafe accel | ✗ banned | player-only strafe-accel mechanic; mobs approximate via hop cadence — scripted bhops read as speed-hack, not vanilla |
| 6 | Drop-down shortcut (take fall damage) | ✓ kit | `dropControl`; damage is *accepted* — guards never guard self-harm (guards.md) |
| 7 | Wall ladder-climb / wall boost | spider only | vanilla climb, validated (`climb.ts`) |
| 8 | Ladder jump (climb wall + leap) | spider only | climb the face → vanilla leap at target — the pack's only "wall bounce" |
| 9 | Vine/ladder/scaffold climb | ✓ vanilla | L1 pathing handles climbables; no kit needed |
| 10 | 1-wide gap squeeze | ✓ all ground mobs | width 0.6 ≤ 1 fits — **spider ✗** (1.4 wide, too broad) |
| 11 | 1-high gap crawl | baby ✓, spider ✓ | hitbox 0.975 / 0.9 < 1; adults, skeleton, creeper ✗ (≈1.7–2.0 tall) |
| 12 | Water-swim shortcut | ✓ zombie/skeleton | vanilla swim AI; creeper/spider swim+drown behavior → VERIFY #10 |
| 13 | Ice / blue-ice slide boost | ✓ vanilla | low friction — `strafeOrbit`/`chargeAt` exploit it; funnels on ice are legit routes |
| 14 | Slime-block trampoline | ✓ vanilla | bounce composes with `blastBoost` timing |
| 15 | Cobwebs | obstacle | route around via probes — slowdown, not a technique for mobs |
| 16 | Water-bucket clutch / pearl / item tricks | ✗ N/A | no item use (R1/R2) — these stay *player counterplay* |
| 17 | Scaffold tower / placed-block shortcuts | enderman only | via `setBlock` under 07 plausibility rules |
| 18 | Portal / route skipping | brain-level | route scoring in strat selection, not a per-mob move |
| 19 | Boat / minecart boost | ✗ N/A | no vehicle control |
| 20 | Mounting (jockey) | baby + spider | vanilla spider-jockey form only (`ride`, 06) — never spawned |

### Per-mob parkour profiles

| Mob | Kit | Signature moves |
|---|---|---|
| zombie (adult) | standard | vault, corner cut, stair-hop, drop-shortcut (eats the fall damage) |
| baby zombie | **enhanced** | `gapSqueeze` routing — walks 1-wide *and* 1-high gaps adults can't (choreography routes babies through "zombie-proof" 1-block gaps); `longJump` reach from 0.45 speed; darts + hop cadence |
| skeleton | standard | kit + `takeHeight` priority (re-takes angles after enderman walls) |
| creeper | **none** | inert — flight is launcher `flingCreeper` only |
| spider | climb kit | `wallClimb` (validated), ladder-jump (climb + vanilla leap), 1-high squeeze; ✗ 1-wide gaps (1.4 broad) |
| enderman | none | vanilla teleport repositioning only |

### Flight (creepers)

Creepers move *only* as projectiles: `flingCreeper` launch from a striking mob,
`busy = true` until landing/explode, optional in-flight re-aim via a second
motion-at-impact (double-boost / mortar strats). See 03 L4/L5; no additional
in-flight controllers — physics is the flight model.

### Teleport

- **Enderman repositioning is vanilla teleport only.** The brain never writes
  enderman position; when observed, the vanilla teleport-aggro handles it and
  the builder plan suspends/relocates. No nudges, no parkour kit for endermen.

## Controllers & safety (apply to every caller)

1. **Write timing** — velocities are written in the mob's brain phase
   (ServerTickEvent post, 01-*.md), one write per tick per mob, then vanilla
   physics integrates. No mid-tick double writes.
2. **Drag & gravity compensation** — solvers divide horizontal targets by
   average drag and pre-compensate `v_y` for `g`; constants from the ProbeJS
   typings dump, fitted once (M0 telemetry) like the ballistics fit.
3. **Clamps** — cosmetic motion ≤ `maxNudgeSpeed` (0.15 b/t); tech exemptions:
   fling ≤1.2, backpedal/dart bursts ≤2× cap, everything else strict.
4. **Drift-cancel (ghosting)** — each tick subtract teammate-push position
   deltas from intended velocity so squads hold formation geometry exactly
   (03 shared contract). **Primary mechanism** — no entity-level collision-
   disable exists in 1.21.1 (18-gap-resolutions); team `collisionRule` is a
   candidate upgrade pending the `v06` probe (mob membership mechanics
   unproven; MC-87984/MC-158597 quirks).
5. **Trace** — every caller logs one line in verbose dump mode: intent,
   computed velocity, clamp applied.

## Terrain probes (shared with scoring)

Movement reads the *same* cached `TerrainBonus` (02-*.md) and adds a local step
map for `takeHeight`/parkour — spot probes only, ≤40 per full scan, no chunk
loads, cached per strat step run. Movement never rescans terrain mid-step.

## Per-mob movement profiles

| Mob | Callers | Caps | Quirks |
|---|---|---|---|
| zombie | `chargeAt` (arc), `laneSlide`, `backpedal`, parkour kit, blast-boost timing | 0.15 cosmetic | launch approach = strike choreography, not a move |
| skeleton | `keepRange`, `strafeOrbit`, `takeHeight`, `backpedal`, parkour kit | 0.15 | re-takes angles after enderman walls |
| creeper | **none** — inert ammunition | — | flight only via launcher `flingCreeper` |
| spider | `strafeOrbit`/`holdSlot` (r=2 wrap), `wallClimb` (validated), ladder-jump (climb + vanilla leap), 1-high squeeze | 0.15 | freeze-aware: never pushes while watched; ✗ 1-wide gaps (1.4 broad) |
| enderman | none (vanilla teleport) | — | builder plans relocate via teleport |
| baby zombie | `dartIn/dartOut`, `chargeAt`, full parkour kit + `gapSqueeze`/`longJump` | 0.15 + burst | decoy jitter weaves through ally slots (ghosting); routes through 1-block gaps adults can't |

## Config additions (`config.ts`)

`jumpPower` (default 0.42), `stuckTicks` (6), `obstacleScanDepth` (2),
`slotTolerance` (0.5). All knob-tunable per tier via existing preset merge —
no new fairness semantics.

## Implementation breakdown (`kubejs/server_scripts/mcagi/movement/`)

The catalog is its own module between the raw L4 writes (`primitives/motion.ts`)
and the callers:

| File | Owns |
|---|---|
| `_types.ts` | `PathPolicy`, `MovementIntent`, probe/step-map types |
| `core.ts` | raw-write funnel: clamps, drag/gravity compensation, drift-cancel, write timing, trace |
| `locomotion.ts` | `chargeAt` (arc), `retreat`, `backpedal`, `laneSlide`, `dartIn/dartOut` |
| `orbit.ts` | `strafeOrbit`, `holdSlot`, `keepRange`, `takeHeight` |
| `parkour.ts` | probes + `vault`, `stairHop`, `scramble`, `dropControl`, `squeezeCheck`, `blastBoost`, `stuckBreak` |
| `climb.ts` | spider-only `wallClimb` validation (vanilla climb, freeze-aware) |
| `pathpolicy.ts` | VANILLA/STEERED/MANUAL enforcement: goal surgery, post-write override, restore |
| `guards.ts` | terrain suicide probes, hazard-herding exemption |

Dependencies: `movement/* → primitives/*, state, config`; callers (`strat/*`,
`mobs/*`) reach the catalog, never the raw writes.

## Tests (vitest, pure — extends 08 list)

- Mock-world integration: orbit radius convergence, `holdSlot` arrival,
  `keepRange` band hold, `laneSlide` arrival timing.
- Parkour feasibility on synthetic terrain profiles (1-block wall, staircases,
  3-block drop, 2-high corridor): trajectories clear or the caller gets a
  failure report — never a silent grind.
- Drift-cancel under simulated teammate-push noise; formation geometry holds.
- `stuckBreak` state machine: intent/displacement divergence → jump → replan →
  report, exactly once each.

## VERIFY additions (M0, extends 08 list)

- Jump power reads as a clean 1-block vault on a vanilla zombie (extends
  VERIFY #6); record the takeoff window empirically.
- `blastBoost` timing: jump within fuse ≤2t converts blast into usable height —
  confirm the knockback+jump composition in-game.
- **#10 Water behavior**: creeper and spider swim/drown semantics (can they
  path through water channels, do they drown) — decides row 12 of the
  feasibility matrix (water-swim shortcuts).