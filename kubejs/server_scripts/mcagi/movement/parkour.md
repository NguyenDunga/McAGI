# parkour.ts — Traversal kit

Athletic movement over terrain: detection probes plus the move set that uses
them. Chases read as parkour, never as pathfinding lag or grinding.

## Probes (shared budget)

`obstacleAhead(depth)` (default `config.obstacleScanDepth` = 2),
`dropAhead()`, `ceilingAbove()`, plus the local `StepMap` builder for
`takeHeight`. One probe pass per mob per phase; ≤40 `blockAt` probes per full
scan; results cached for the tick.

## Moves

| Function | Trigger | Action |
|---|---|---|
| `vault(mob)` | obstacle 1 block high, dist ≤0.6 | `applyJump` at the takeoff window (empirical from VERIFY #6), horizontal velocity preserved |
| `stairHop(mob)` | ascent ≤1 block | walk-jump cadence, no extra impulse |
| `scramble(mob, point)` | slope/scree (staircase of ≤1 steps) | continuous `chargeAt` + hop cadence, cap applies |
| `dropControl(mob)` | drop ahead | ≤3 b: run off; ≥3 b: cut horizontal velocity at the lip (landing clamp) |
| `squeezeCheck(mob, v)` | headroom <1.8 above intent vector | abort route, report to caller — no crouch hacks |
| `blastBoost(mob, fuseTicks)` | friendly detonation, fuse ≤2t | jump *into* the blast; vanilla knockback becomes a vertical boost pad (VERIFY window) |
| `stuckBreak(mob)` | intended vs actual displacement <0.05 b/t for `config.stuckTicks` (6) | one jump + lateral jitter → one catalog replan → report failure to caller; never grind |
| `gapSqueeze(mob, gap)` | 1-block-wide/tall gap on route | probe gap vs mob hitbox: baby (0.3×0.975) fits 1-wide *and* 1-high; spider (1.4×0.9) fits 1-high only; adults fit 1-wide only; never force a fail |
| `longJump(mob, gap)` | gap ≤ reach | `chargeAt` burst + `vault` at lip; reach = speed × airtime — a speed stat, never a scripted boost |

## Rules

- Detection is probe-based and cheap; action is *timing*, never teleport.
- Failure is always reported upward (`false`/reason) — callers decide re-route;
  the kit never silently picks a new goal.
- Used by every mob except creepers (inert) and endermen (vanilla teleport).

## Hard physics facts (never design against these)

- Jump ceiling ≈ **1.10 blocks** (v₀=0.42, g=0.08/t) — 1-block vault yes,
  2-block jump never; 2-block obstacles are stairs/enderman route/blast boost.
- Hitboxes: adult 0.6×1.95 · baby 0.3×0.975 · skeleton 0.6×1.99 · creeper
  0.6×1.7 · spider 1.4×0.9 · enderman 0.6×2.9.

## Per-mob ability profile (full matrix: design/09)

| Mob | Kit | Signature |
|---|---|---|
| zombie | standard | vault, corner cut, drop-shortcut (eats fall damage) |
| baby zombie | **enhanced** | `gapSqueeze` through 1-wide *and* 1-high gaps; `longJump` from 0.45 speed |
| skeleton | standard | kit + `takeHeight` priority |
| creeper | **none** | inert — launcher fling only |
| spider | climb kit | `wallClimb`, ladder-jump, 1-high squeeze; ✗ 1-wide |
| enderman | none | vanilla teleport only |

Banned: scripted bunny-hop / strafe-accel (reads as speed-hack). Item tricks
(pearl, bucket) stay player counterplay. Portal shortcuts are brain-level
route scoring, not kit moves.