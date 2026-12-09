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

## M3 section — artillery strats (WP4)

Harness: `spyOps` L5-extended (`prime`/`defuse`/`charge` recorders **plus an
interleaved `order` log** — the prime-after-anchor lock asserts against
`order`; lands with the fuse seam); compositions from
`makeMob("zombie"/"skeleton"/"creeper")`; kill switches pin strats where a
cleaner probe is needed (M1/M2 precedent).

**Registry**

- `STRATS` key order equals the append-only list; `byKey` round-trips all
  five new keys; weights ordered 13 < 20 < 22 (solo < pair < triple).
- `candidates()`: zombie+creeper ⇒ `zombie_creeper`; creeper-only ⇒ just
  `creeper`; skeleton+creeper ⇒ `skeleton_creeper`; kill switch off ⇒
  filtered, others survive.

**Pure selectors**

- `chooseVariant(terrain)`: `lavaNear > 0` ⇒ trapdoor; `ledgeNear > 0` ⇒
  trapdoor; both 0 ⇒ launch; all-zero terrain ⇒ launch (fail-open).

**Lifecycle (runPhases, ops-asserted — the M2 pattern)**

- `creeper` solo: ≥1 `setTarget` on the player; **zero `prime` calls at any
  point** (solo never primes — vanilla swell).
- `zombie_creeper`: exactly one `prime(creeperUid, 30)` after the anchor
  phase; `setMotion` on the creeper uid no earlier than the `strikeDelay`
  schedule; `|v| ≤ FLING_MAX_SPEED`.
- `zombie_creeper` trapdoor: `terrain.lavaNear = 1` ⇒ aim at the player's
  feet cell, not the predicted body position.
- `skeleton_creeper`: `prime(…, 40)`; airburst records one `shootArrow`
  (strike) **and** one `setMotion` on the creeper uid; `coverInLane = 1`
  shifts the aim to the lane block.
- `skeleton_skeleton_creeper`: two strikes — first from A's uid, re-aim from
  B's uid, both `setMotion` on the same creeper uid; the re-aim is a
  clamp-safe short-horizon correction (a full-arrival solve goes unreachable
  as the fuse burns); creeper gone mid-flight ⇒ boost2 skips, squad runs on.
- `skeleton_zombie_creeper`: `prime(…, 45)`; cannon motion has
  `|v.y| > |v.x| + |v.z|` (mortar); steer nudges horizontally toward
  predicted pos.
- **Break conditions:** creeper removed mid-strat ⇒ regroup, no deadlock
  (loop law holds for all five); hold-style steps time out at
  `60 × cooldownMult × timeoutMult` (±1 phase).
- **Prime-after-anchor:** for every priming strat, the first `setTarget` on
  the player precedes the first `prime` in the ops log (VERIFY #3 caveat as
  a regression lock).

**Deferred to arena (recorded):** fling arrival ±2t in-game · trapdoor
griefing value · carve expected volume (#14 — stochastic; never shape-
asserted in any suite).
