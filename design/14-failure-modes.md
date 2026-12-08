# 14 — Failure Modes & the Fail-Open Doctrine

Owns what happens when things go *wrong at runtime*. The doctrine in one line:

> **Every fault degrades to vanilla behavior and a regroup. Nothing crashes the
> tick, nothing deadlocks a squad, nothing leaves a mob half-modified.**

This is not mercy (no fairness layer, R3) — it is robustness. A squad that
errors out dissolves; its mobs act vanilla until re-detected. The loop (04) will
re-form them and re-score; a fresh commit is a fresh start.

## The five laws

1. **Never crash the tick.** Every `main.ts` entrypoint (tick, join, leave,
   chat) and every runner hook call (`onEnter`/`run`/`isBroken`/`onExit`) is
   wrapped by the fail-open guard. A throw is logged **once per module per 100
   ticks** (rate-limited, with stack), and that mob's/squad's work for this
   phase is skipped — no retry storms.
2. **Never deadlock a step.** The step timeout (12-*.md: `60 × cooldownMult ×
   timeoutMult`) is the backstop for *any* stuck condition, including silently
   failing completion checks.
3. **Never leave a mob half-modified.** Policy surgery is restored on *every*
   exit path — advance, break, dissolve, brain-off, and the error path (the
   guard runs `onExit` restore before swallowing). `busy` locks carry a 200t
   TTL watchdog (12-*.md). `/mcagi … off` (`enabled=false`) runs the full
   restore sweep: all policies restored, all `busy` cleared, all squads dissolved.
4. **Degrade to vanilla.** On unrecoverable error: dissolve the squad, restore
   policies, let vanilla AI run. Mobs are never left target-locked to nothing
   with movement suppressed.
5. **Self-heal invariants.** The rescan pass (every `rescanInterval`, 04) runs
   cheap invariant checks (02 list): members ⊆ live mobs, one leader, ≤1 squad
   per mob, strat⇒executing. Violations are repaired by rebuilding the squad
   from `state.mobs`; unrepairable → dissolve the squad (logged as `error`).

## Failure-class table

| Class | Detection | Response |
|---|---|---|
| Interop unavailable (goal surgery, `startRiding`, collision disable) | capability probe at M0/M1, recorded per mob type | record fallback for the session: post-write override (09) / degrade feature (jockey → solo harass; ghosting → drift-cancel) |
| Primitive throws (any L1–L5 call) | fail-open guard | log (rate-limited); break the squad's strat → regroup; cooldown gates prevent retry storms |
| Typing drift (KubeJS/game update renames a field) | **compile time** — `tsgo` against typings dump | never a runtime class; re-dump + fix. Runtime field-existence asserts run once at M0, then are trusted |
| Terrain probe failure (chunk-edge, unloaded) | probe returns `unknown` | bonus field reads `false` — scoring loses a bonus, never errors |
| Stale `busy` lock | 200t TTL in L1 pass | force-clear + trace log; owning tech's completion watcher re-runs |
| Event log overflow | ring buffer wraps | oldest dropped silently (13-*.md) |
| Tick budget overrun | phase work exceeds 08 budget | skip remaining phase work this tick; **no catch-up bursts**; set telemetry flag for the arena report |
| Leader dies mid-`onEnter` | invariant check | leadership transfer (02) before the next phase; current step's `onExit` still restores |
| Squad target quits | player-leave hook | dissolve squad (no pursuit state survives quit; `pearlTag` logic is per-session) |

## What is explicitly NOT a failure mode

- **Combat losses** — squad wiped, strat broken repeatedly, player escapes:
  that is the design working (loop until dead, 04).
- **Unfair outcomes** — one-shot boxed players, volley chains: no caps, no
  mercy, no intervention (R3). `14` never softens difficulty.
- **Boring kills** — filtered statistically by telemetry decay (13-*.md), not by
  runtime rules.

## Testable surface

The guard itself is pure logic and gets vitest coverage (14 hooks, rate-limit
window, restore-on-error ordering, self-heal repair paths) — see
`tests/commit-loop.md` (failure injection) and `tests/harness.md`.
