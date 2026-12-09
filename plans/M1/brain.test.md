# brain.test.md — `tests/commit-loop.test.ts`

**Tests:** `brain/` as pure logic over mock state via `runPhases`
(`tests/harness.ts`). M1 acceptance suite — cases lifted 1:1 from
`tests/commit-loop.md`.

## Detection & binding

- Nearest-squad-within-cohesion join; `squadCap` enforced; over-cap mobs stay
  unaffiliated. Found-new within 24 of a player; beyond ⇒ vanilla.
- Role binding by preference; ties nearest-first (uid order); `'any'` last;
  baby zombie claims flank — role `raider` never exists (11).
- Invariant repair: injected member-death rebuilds squads; double-affiliation
  repaired; unrepairable ⇒ dissolve.

## Commit & execution

- Argmax; deterministic tie-break by registry index (highest wins).
- Missing required ⇒ not a candidate; missing optional ⇒ sub-beat skipped;
  all-empty step completes instantly (no deadlock).
- Advance on `run()===true`; timeout `60×cooldownMult×timeoutMult` ⇒ break;
  `isBroken` checked **before** `run` each phase.
- `onEnter`/`onExit` exactly-once on advance, break, dissolve (spy steps).

## Break / regroup / dissolve

- Break → regroup → rescore may pick a **different** strat after a
  composition change (two throwaway strats defined in-test).
- Leader death mid-step ⇒ lowest-uid survivor leads; current step's `onExit`
  restore still runs.
- All-LOS-false ⇒ dissolve; target quit ⇒ dissolve.

## Failure injection (14)

- `run()` throws ⇒ caught, strat breaks, `onExit` ran, log once per
  rate-limit window (assert count over 3 phases). `isBroken()` throws ⇒ same.
- Stale `busy` (200t TTL) force-cleared by the L1 sweep.
- `enabled=false` sweep: squads dissolved, busy cleared, `runPhases` no-op.

## Rules

Mock state only — no game imports. Seeded `mulberry32` only where fixtures
jitter. Each run starts from `reset()` + `resetConfig()`.
