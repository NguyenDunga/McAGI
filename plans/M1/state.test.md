# state.test.md — `tests/state.test.ts`

**Tests:** `state.ts` helpers + invariant fixtures. Imports `state.ts` +
`tests/harness.ts` only — no game imports, no RNG needed.

## Cases

**uid / phase** — `phaseOf(uid) = uid % 4` (sample 0..999); uids unique via
monotonic `makeMob`.

**Tech cooldown contract (11)** — fresh mob `isTechReady` true for all keys;
`consumeTech` sets `base × mult`; decrement to ≤0 ⇒ ready again; consuming one
key never gates another.

**reset()** — mutate all three maps + telemetryLog → `reset()` empties all;
same map instances, empty; `tickCount` back to 0.

**Invariant fixtures (02)** — `makeSquad` satisfies: leader ∈ members and is
the lowest uid; every member's `squadId` = squad id; `phase='scoring'`;
`terrain` all-zero (`zeroTerrain()` equality); `group` empty; `assignments`
empty. (Enforcement itself is asserted in `commit-loop.test.ts`.)

**Velocity** — `velocity = pos − prevPos` after one simulated sample step
(math asserted once, wherever the helper lives).
