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

## M4 section — utility strats, catalog 32 (WP2–WP5)

Spec: the `strat.plan.md` M4 section. Harness: `spyOps` extended with
`place`/`clear`/`ride` recorders (same `order` log); `mockWorld` from WP1 for
movement-asserted lifecycles; compositions from `makeMob` (spider/enderman/
baby-variant).

**Registry & catalog count (the gate lock)**

- `STRATS` key order equals the append-only list (WP2→WP5); `byKey`
  round-trips all 23 new keys.
- **Catalog count = 32**: `STRATS` minus `dummy` has exactly 32 entries —
  the v1.1 gate as a test (M4 gate: "catalog-count test = 32").
- Weight bands: solo < pair < triple < 5-mob set plays < `full_squad`
  (ordered assertion over the new keys).
- `candidates()`: enderman+zombies ⇒ enderman family reachable; spiders alone
  ⇒ `spider` candidate; kill switch off ⇒ filtered, others survive; empty
  members ⇒ empty, no throw.

**Lifecycle (runPhases, ops-asserted — the M2/M3 pattern)**

- `enderman_solo`: every `place` call respects the ≤1/4t schedule (order-log
  gaps ≥4t); fluids in the fixture ⇒ no plan, rescore (no `place` at all);
  on strat exit, `clear` calls are the exact reverse of the `place` order.
- Deterrence: crosshair fixture (dot > 0.95 @ ≤16) ⇒ placement suspends (zero
  `place` while observed); suspension >100t ⇒ step reports broken, squad
  regroups (loop law).
- `enderman_creeper`: first `setTarget` on the player precedes the first
  `prime` in the `order` log (prime-after-anchor, VERIFY #3) — same lock as
  M3, extended to the new priming keys.
- `spider` / `spider_spider`: two spiders hold **opposite** orbit slots
  (position assertions over `mockWorld`); a watched spider receives **zero**
  movement ops (freeze never fought); leap-stage damage path emits no kit ops
  (vanilla leap via L1).
- `baby_zombie_spider`: spider present + interop flag on ⇒ `ride` recorded;
  flag off or spider dies ⇒ degrade to solo-raid steps, no deadlock.
- Anvil family (`zombie_zombie`, `zombie_skeleton_spider`): steering pushes
  the player **away from open space** — asserted by the lane/block point side
  relative to the terrain fixture.
- `full_squad`: break at any step ⇒ regroup ⇒ a next-best candidate exists
  (no deadlock); composite finisher picks trapdoor vs airburst by terrain
  fixture.
- **Loop-law sweep:** for all 23 new keys, a frozen-player scenario times out
  every hold-style step at `60 × cooldownMult × timeoutMult` (±1 phase).

**Deferred to arena (recorded):** crosshair-dot realism under real camera ·
goal-surgery availability (#9) · jockey `ride` live (#7 re-verify on the
pinned stack) · blast-boost window (#6) · ice/slime interactions (09
feasibility). Never shape-asserted headless (M3 carve precedent).

## M4.5 section — siege & triples, catalog 40 (WP4–WP6)

Spec: `design/16-strat-expansion.md` + `design/15-terrain-warfare.md`;
helpers: `siege.md`. Cases (1:1 with `strat.test.ts` M4.5 describes):

- **siege helpers**: `ladderRung` breach/plunge/seal/bait choice incl. the
  null-read ⇒ bait law; `faceAim`/`oppositeFaceAim` face-cell geometry +
  null-without-read; `sealCells` copy + empty-skip law; `funnelCenter`
  breach-mouth preference.
- **siegeTerms scoring (15 §5)**: zero without reads (pre-M4.5 scoring
  unchanged); siegeValue house+ladder +2; wastedFuses stone-house −3
  (net −1 with siegeValue); plungeValue roofAbove+fire +2; reachFit/
  reachMismatch pairing (fire@walk −4, fire@plunge +2, presence@walk +2,
  presence@plunge/sealed −4 — penalty, never ban).
- **v1.2 keys**: the 8 new keys resolve in `candidates()` for their
  compositions; composition gate rejects two zombies for
  `zombie_zombie_zombie`; `creeper_creeper_creeper` primes the 35/45/55
  triangle with setTarget interleaved before EVERY prime (VERIFY #3);
  `zombie_creeper_creeper` primes A=40/B=60 and strikes; `enderman_spider`
  seals doorCells on the ≥4t schedule through the build ledger (no doors ⇒
  seal skips).
- **Registry**: catalog-count gate moves 32 → **40**; append-only order
  lock extended with the 8 M4.5 keys (triples then siege, after
  `full_squad`).
