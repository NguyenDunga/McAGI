# 13 — Telemetry & Traces

Owns everything the system *records* about itself: the always-on event log, the
opt-in trace stream, the boring-death metric, and the M5 weight-decay formula.
Scoring inputs live in 04; this doc owns what happens **after** commits.

## Two streams

| Stream | On by default | Cost rule |
|---|---|---|
| **Event log** | yes — always on, in-memory | append is O(1); no string building, no JSON per event |
| **Trace** | no — verbose dump mode only | one line per primitive/catalog write when on (03/09 contracts) |

The event log is a bounded ring buffer: **2000 entries**, oldest dropped. It is
runtime-only like all state (02) — restart clears it; that is acceptable (M5
tuning works off sessions, not history archives).

## Event schema

```ts
type TelemetryEvent =
  | { kind: 'commit';  tick: number; squadId: number; strat: string;
      score: number; members: number; roles: Role[] }
  | { kind: 'stepBreak'; tick: number; squadId: number; strat: string; step: string;
      stepIndex: number; stepTimer: number; reason: 'broken' | 'timeout' }
  | { kind: 'stratEnd'; tick: number; squadId: number; strat: string;
      outcome: 'kill' | 'broken' | 'timeout' | 'dissolved';
      durationTicks: number; spectacle: SpectacleFlag[] }
  | { kind: 'playerDown'; tick: number; victim: Uuid; groupSize: number;
      squadId: number | null; focus: boolean }
  | { kind: 'dissolve'; tick: number; squadId: number; reason: 'empty' | 'noLOS' | 'error' };

type SpectacleFlag =
  | 'launch' | 'airburst' | 'trapdoor' | 'lineClear'
  | 'seal' | 'volleyKillshot' | 'mortar' | 'boost';
```

- `stratEnd` fires when an executing strat terminates: the focus died with no
  group left to refocus (`kill`), step break (`broken`), or squad dissolved
  mid-strat. `durationTicks` = ticks from `commit` to termination.
- `playerDown` fires on every player death inside an engagement (19) —
  `focus` marks whether the squad's target fell. Squads refocus instead of
  dissolving while the group lives, so boring-death math is unchanged:
  per-event, per-strat.
- `spectacle` accumulates flags while the strat executes (a fling solved →
  `launch`; a seal plan placed ≥1 cell → `seal`; …). It is the boring-death
  input below. Flags are recorded by the primitives/catalog via O(1) writes to
  the squad's current event accumulator.

## Trace line format (verbose dump mode)

```
[mcagi] <tick> <module> <mob-uid> <tech> <intent> v=<vx,vy,vz> clamp=<tier> <extra>
[mcagi] 12480 motion 42 laneSlide t=0.62 v=(0.11,0.00,-0.09) clamp=cosmetic
```

One line per write; never more than one line per tech per tick. Traces exist for
M5 debugging and arena observation — they are *not* persisted.

## Boring-death metric (M5 input)

A `stratEnd` with `outcome === 'kill'` is **boring** when **both**:

1. `durationTicks < config.boringKillTicks` (default **60**) — the kill was fast;
2. `spectacle.length === 0` — no set-play flag fired (pure vanilla chase).

Boring kills are the north-star failure mode (00): statistically filtered, never
rule-banned (04 "telemetry → weight decay").

## Weight decay — effective weights (settled)

Decay never mutates `StratDef.baseWeight` (registry stays source truth, and the
process is reversible). Scoring uses an **effective weight**:

```
boringStreak(strat)   // consecutive boring kills for this strat
effectiveWeight(strat) = baseWeight × max(0.40, 0.95 ^ boringStreak)
```

- Any non-boring `stratEnd` (kill with spectacle, broken, timeout) **resets the
  streak to 0** — a strat is only punished while it keeps producing vanilla chases.
- Floor 0.40: a decayed strat can still win when nothing else is executable —
  spectacle *when possible* (05 `creeper` solo law), never impossible.
- Streaks live in `state.ts` telemetry block (runtime-only, cleared on restart —
  M5 may later persist them; v1 does not).

## /mcagi dump output format

```
/mcagi dump
  config: tier=3 squadCap=6 cohesionRadius=20 reactionTicks=5 …
  squads: #1 focus=Steve group=3 pins=2 state=executing strat=zombie_skeleton step=1/3 score=9
  telemetry (per strat): attempts kills boring% avgDuration effWeight
    zombie_skeleton      14  9   21%   38t   9.00
    creeper              3   1   67%   22t   8.57   ← decaying
```

## Budget law

Event append is a struct push — no allocation beyond the event object, no
formatting. Formatting happens only in `/mcagi dump` (admin action). If the ring
buffer wraps mid-engagement, nothing else changes (14-*.md overflow rule).
