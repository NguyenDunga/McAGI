# 12 — Step Runner (Execution Runtime)

Owns *how* `StratDef.steps` actually execute. The loop shape lives in
`04-squad-brain.md`; type shapes in `11-types.md`; this doc fixes lifecycle
semantics, policy application, role binding, dispatch, and budgets so every
strat file behaves identically under failure.

## Where it lives

The runner is **`brain.ts` internals** (not a new module) — it is the only code
that calls `StepDef` hooks. Strat files never call the runner; they are called by it.

## Step lifecycle

```
commit(squad)
  └─ squad.state='executing'; squad.step=0
     onEnter(step 0)                    ← policies applied, L1 locks injected
loop (leader's brain phase, 01-*.md):
  if step.isBroken(ctx)      → breakStrat(squad)        // onExit runs first
  if step.run(ctx) === true  → onExit(step n); step++; onEnter(step n+1)
  else if ++stepTimer > 60 × cooldownMult × (timeoutMult ?? 1)
                             → breakStrat(squad)        // timeout counts as break
  else keep step (run() is called EVERY brain phase — steps are incremental)
```

- **`run()` is a per-phase poll, not a one-shot.** It may be called dozens of
  times per step; each call does one tick's worth of choreography (one velocity
  write per mob, one volley gate check, …). Completion is a *condition*, checked
  and returned — never a callback.
- **Order is fixed**: `isBroken` → `run`. A broken step never gets a run() call
  on the same phase.
- **`onEnter`/`onExit` are exactly-once per step**, including on break and
  dissolve. They are the *only* place policies change (11-*.md).

## Policy application (step-scoped)

On `onEnter`, for each `policies[role]` the step declares, the runner calls
`pathpolicy.setPolicy(mob, policy)` for every member bound to that role.
On `onExit` (advance **or** break **or** dissolve) it calls `restorePolicy(mob)`.

- Steps that declare nothing inherit the **per-mob free-form default** (09 table) —
  no restore needed.
- Mixed policies across members in one tick are normal and legal (09).
- **Exception safety**: the runner wraps `onEnter`/`run`/`isBroken` in the
  fail-open guard (14-*.md); the guard *always* runs `onExit` restore paths, so
  a thrown error can never leave goal-surgery active on a dead/dissolved squad.

## Role binding & graceful degrade

- At commit (04), members are bound to roles: `squad.bindings: Map<Role, Uuid[]>`.
- `StepCtx.member(role)` returns the first bound mob that is **alive, present in
  `state.mobs`, and not `busy`**; `members(role)` returns all.
- A step whose `required` role has no bound member: that sub-beat is **skipped**,
  not failed (optional-slot degrade, 04). If *all* of a step's roles are empty,
  the step completes instantly (`run() === true`) — strats must never deadlock
  on empty geometry.

## Mob dispatch

Steps move mobs by calling behavior modules — never entity internals:

```ts
// inside a strat step's run(ctx):
for (const m of ctx.members('range')) behaviors.for(m).onStep(toCtx(m), this);
```

- `onStep` is called once per brain phase per member; it performs that member's
  slice (movement intent via the catalog, volley gates, quirk checks).
- Quirks are checked inside `onStep` (owner mob files) or dispatched by
  `adaptation/duel.ts` (10-*.md) — the runner knows nothing about quirks.

## Busy & tech-Cd contract

- A tech that spans ticks (fling in flight, wall-climb commit, jockey mount)
  sets `MobState.busy = true` on start and is the **sole** clearer of it.
- `busy` has a **TTL of 200t** (watchdog, 14-*.md): the L1 pass decrements and
  force-clears stale locks, logging a trace — a stuck `busy` can never freeze a
  squad permanently.
- `run()` skips `busy` members for *new* techs (`member()` filters them) but
  the owning tech's completion check (e.g. fling landed/exploded) still runs —
  physics watchers live in the owning primitive, polled from the L1 pass.

## Budget law

Per brain phase a step's `run()` is **O(bound members)** — no terrain scans, no
entity lookups, no chunk touches, no string building. Terrain comes from the
cached `TerrainBonus`/`StepMap`; heavy work happened at commit (02/04). Budget
numbers: 08-*.md (≤0.3ms per phase @ 10 squads).

## Determinism notes

- No `Math.random` in completion conditions or scoring — tie-breaks are registry
  order (11-*.md). Cosmetic jitter (dart lateral jitter, human-error spread) may
  use `Math.random`; tests inject a seeded RNG where they assert on it.
- The runner advances **at most one step per phase** — no fast-forward through
  instantly-completing steps beyond the empty-geometry rule above.
