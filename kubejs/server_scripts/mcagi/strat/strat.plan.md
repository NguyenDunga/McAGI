# strat.plan.md — `strat/index.ts` + `strat/dummy.ts` (WP3)

**Specs:** `kubejs/.../strat/index.md`, `strat/_types.md`, `design/05`
(registry semantics). **Depends on:** WP1. **Blocks:** brain.

## `strat/dummy.ts` — the commit-loop exercise strat

```
key: 'dummy'   required: ['shield']   baseWeight: 10   flags: 'dummy'
steps:
  approach — run(): stepTick ≥ 40 → true (tests advance)
             isBroken(): target dist > 64 (tests break)
  hold     — run(): false; timeoutMult: 2 (tests timeout: 60×cooldownMult×2)
```

No entity mutation — steps read only `ctx` counters + `ctx.target` position
(pure math). No possible deadlock: advance or timeout always fires.

## `strat/index.ts` — registry

- `STRATS: StratDef[]` — append-only; **array index = tie-break (highest
  wins)**, never reorder. M1 contents: `[dummy]` (catalog grows here in M2+).
- `byKey(key)`; `candidates(members, cfg)` — filter by kill switch
  (`cfg.isStratEnabled(flags)`) + every `required` role claimable from the
  member role multiset; returns registry order.
- `isEnabled(strat, cfg)` re-export for brain.

## Acceptance

- [ ] Append-only order documented in header comment.
- [ ] `candidates` stable order; empty members ⇒ empty, no throw.
- [ ] ≤120 lines/file, ≤60 lines/function.

---

# M2 section — soft-command strats (WP4)

**Specs:** `strat/zombie.md`, `strat/skeleton.md`, `strat/zombie_skeleton.md`,
`design/05`. **Depends on:** M2 WP1–WP3. Landed:

- `strat/zombie.ts` — `zombie` (shield, weight 12): `approach` (L1 lock via
  ops; reach ≤2.5 advances; broken >24 for 40t — squad-keyed `farSince`
  memory, cleared on entry) → `pressure` (lane slide when a ranged ally
  exists; vanilla swing otherwise).
- `strat/skeleton.ts` — `skeleton` (range, weight 14): single looping
  `volleyOrbit` step — range-keep motion + `volleyPlan` bursts through ops;
  broken on death or `lastSeenTarget=false` (burst dropped, 18 §2).
- `strat/zombie_skeleton.ts` — `zombie_skeleton` (shield+range, weight 18):
  single looping `shieldVolley` step (lane block + peel + bursts). **Loop
  law learned in review:** a step that never completes starves everything
  behind it — repeating beats live in ONE step, not sequential steps.
- `strat/index.ts` — append-only order: `dummy, zombie, skeleton,
  zombie_skeleton`.

M1 test note: `brain.test.ts` and the dummy-lifecycle cases pin the M2 keys
off (real strats out-weight the probes by design).

## Acceptance (M2)

- [x] Registry append-only; weights ordered (pair > solo > dummy).
- [x] Every step: advance OR break OR timeout — no deadlock (loop law above).
- [x] Steps touch the world only via `ctx.ops` (grep: no entity access).
