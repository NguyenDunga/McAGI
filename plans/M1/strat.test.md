# strat.test.md — `tests/strat.test.ts`

**Tests:** `strat/index.ts` + `strat/dummy.ts` via `runPhases` (harness).
No game imports; clock via `stepClock(n)`, never `Date.now()`.

## Cases

**Registry** — `STRATS` contains `dummy` once; `byKey` round-trips; unknown →
`null`. Tie-break rule: with two equal-score strats the higher registry index
wins — the second strat is a throwaway defined **in-test**, never in the
registry file.

**candidates()** — squad with a `shield` member ⇒ candidate; only `range`
members ⇒ filtered (missing required); `strats.dummy = false` ⇒ filtered;
empty members ⇒ empty array, no throw.

**Dummy lifecycle (runPhases)** — step `approach` advances after 40 ticks →
stepIndex 1; `isBroken` trip (target > 64 away) ⇒ break to regroup; `hold`
never completes ⇒ timeout at `60 × cooldownMult × 2` (±1 phase) ⇒ break;
spy-step `onEnter`/`onExit` exactly-once wiring for this strat (shared
exactly-once assertions live in `commit-loop.test.md`).
