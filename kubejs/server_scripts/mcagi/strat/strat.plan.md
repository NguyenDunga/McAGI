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

---

# M3 section — artillery strats (WP4)

**Specs:** `strat/creeper.md`, `strat/zombie_creeper.md`,
`strat/skeleton_creeper.md`, `strat/skeleton_skeleton_creeper.md`,
`strat/skeleton_zombie_creeper.md`, `design/05`. **Depends on:** M3 WP1
(fuse seam + `strikeDelay`), WP2 (terrain), WP3 (creeper behavior).

## File split

```
strat/
  creeper.ts                        — solo Lurker
  zombie_creeper.ts                 — pair Launcher/Trapdoor (+ chooseVariant)
  skeleton_creeper.ts               — pair Airburst/Line-clear
  skeleton_skeleton_creeper.ts      — triple Double Boost Bomb
  skeleton_zombie_creeper.ts        — triple Air Bomb (mortar)
  index.ts                          — registry append
```

## Registry

Append-only order (index = tie-break, never reorder): `… zombie_skeleton,
creeper, zombie_creeper, skeleton_creeper, skeleton_skeleton_creeper,
skeleton_zombie_creeper`. Weights (arena-tuned later; ordering is the point):
`creeper` 13 · `zombie_creeper` 20 · `skeleton_creeper` 20 ·
`skeleton_skeleton_creeper` 22 · `skeleton_zombie_creeper` 22 — solo < pair <
triple. Kill switches: `config.strats[<key>]` — no config change (`
isStratEnabled` is fail-open on unknown keys).

## Per-strat shape (loop law: every step advances OR breaks OR times out)

- **`creeper`** (solo, `['demo']`): `stalk` — L1 re-inject via `l1Due` each
  phase; advance at dist ≤ 2.5 (cornered). `hold` — run false,
  `timeoutMult: 2`; vanilla hiss/detonate does the kill; timeout → regroup.
  **Never calls `prime`** — solo relies on vanilla swell (the boring-death
  fallback, allowed only where nothing better is executable).
- **`zombie_creeper`** (pair, `['shield','demo']`): pure
  `chooseVariant(terrain): "trapdoor" | "launch"` (`lavaNear > 0 ||
  ledgeNear > 0` ⇒ trapdoor). `prime` (onEnter `ops.prime(creeper, 30)`;
  advance) → `strike` (schedule = `strikeDelay(30, flightTicks)` from
  `stepTick`; `solveFling(creeper.pos → predicted player pos,
  remainingFuse)` ⇒ `ops.setMotion(creeperUid, v)`; trapdoor aims under the
  player's feet). Break: creeper gone pre-detonation.
- **`skeleton_creeper`** (pair, `['range','demo']`): `pin` (reuses
  `volleyPlan` from mobs/skeleton.ts — strats may import pure mob helpers) →
  `prime` (40) → `airburst` (arrow-strike: `ops.shootArrow` at the creeper +
  fling to `predictPos(target, flight)`) · `lineClear` branch when
  `terrain.coverInLane > 0` (fling aimed at the lane block). Break: creeper
  dies pre-detonation.
- **`skeleton_skeleton_creeper`** (triple, `['range','range','demo']`):
  `prime` (50) → `boost1` (A arrow-strike, low arc at current predicted pos)
  → `boost2` (B arrow-strikes the *flying* creeper — re-solve to the *new*
  predicted pos; skip if A's fling already landed) → `suppress` (staggered
  volleys via `crossfireOffset`). Break: creeper dies pre-first-strike or
  both skeletons die.
- **`skeleton_zombie_creeper`** (triple, `['range','shield','demo']`):
  `prime` (45) → `cannon` (zombie melee-strike; mortar profile = short
  `strikeDelay` window + high-`v_y` solve; `solveFling`'s clamp keeps physics
  honest) → `steer` (skeleton arrow-strike horizontal nudge onto predicted
  pos) → `pressure` (range volleys; re-pop if dodged). `coverInLane` ⇒
  mortar aims at the cover block. Break: creeper dies pre-detonation or
  zombie dies pre-pop.

**Two M3 laws:** every priming step runs **after** the squad's L1 anchor is
on (VERIFY #3 AI-gate caveat — prime-with-no-player-near defuses via vanilla
AI); every fling step consumes `remainingFuse` at strike time, never the
declared fuse.

## Acceptance (M3)

- [ ] Registry append-only; weights ordered solo < pair < triple.
- [ ] Every step: advance OR break OR timeout — no deadlock (loop law).
- [ ] Steps touch the world only via `ctx.ops` (grep: no entity access).
- [ ] Prime-after-anchor ordering provable in `strat.test.ts` (ops log).

---

# M4 section — utility strats, catalog reaches 32 (WP2–WP5)

**Specs:** `strat/<key>.md` (per-key specs exist for every key below),
`design/05` (v1.1 entries), `design/07` (boxing), `design/09` (movement).
**Depends on:** M4 WP1 (movement catalog), WP2–WP4 mob behaviors.

> **v1.2 boundary:** `enderman_spider` and the six triple-siege keys
> (`zombie_zombie_zombie`, `skeleton_skeleton_skeleton`,
> `spider_spider_spider`, `creeper_creeper_creeper`,
> `skeleton_creeper_creeper`, `spider_creeper_creeper`,
> `zombie_creeper_creeper`) belong to `design/16` — **M4.5, not here**
> (05 v1.2 note). M4 lands exactly the **32 v1.1 keys**.

## Contract change (the M3-fuse precedent)

`EntityOps` grows, in the same WP as the first consumer:
`place(uid, cell, block)` / `clear(uid, cell)` (enderman build + teardown,
rate-limited caller-side) and `ride(babyUid, spiderUid)` (jockey). `NULL_OPS`
no-ops; `spyOps` records all three + the interleaved `order` log (the
suspend/teardown locks assert against `order`). No other seam change —
movement reaches the world through the existing `setMotion`/`jump` ops.

## Registry — append-only order (index = tie-break, never reorder)

WP2 → WP5, solo → pair → triple → 5-mob → composite:
`enderman_solo, enderman_squad, enderman_skeleton, enderman_creeper,
enderman_zombie, spider, spider_spider, spider_skeleton, spider_creeper,
spider_zombie, baby_zombie, baby_zombie_spider, baby_zombie_skeleton,
baby_zombie_zombie, baby_zombie_creeper, zombie_skeleton_skeleton,
zombie_zombie, creeper_creeper, skeleton_skeleton, zombie_skeleton_spider,
zombie_zombie_skeleton_skeleton_creeper,
spider_zombie_skeleton_skeleton_creeper, full_squad`.
Weight bands (arena-tuned later; **ordering is the point**): solo 13–15 ·
pair 20 · triple 22 · 5-mob set plays 26 · `full_squad` 28. Kill switches:
`config.strats[<key>]` — no config change (`isStratEnabled` fail-open on
unknown keys, M3 precedent).

## Per-family shape (loop law holds for every key: advance OR break OR timeout)

- **Enderman family (WP2):** every build step emits `place` through ops under
  the `boxplan` schedule (≤1/4t); `onExit` runs `reverseOnExit` — **exact
  reverse, the M4 gate's clean-reverse lock**; `observed` suspends placement
  (ops log shows no `place` while suspended), >100t ⇒ broken.
  `enderman_solo` = boxing (pattern from terrain scan; fluids ⇒ skip ⇒
  rescore). `enderman_squad` = bait-box + builder route terminating in a
  skeleton lane or creeper prime zone. `enderman_skeleton` = blindside snipe
  (walls the sightline, volleys down it). `enderman_creeper` = sealed room —
  **prime-after-anchor law applies** (VERIFY #3). `enderman_zombie` = tomb.
- **Spider family (WP3):** wrap steps are MANUAL-policy orbit slots
  (`orbitSlot`, opposite pairs at r=2); policy set only in `onEnter`/`onExit`;
  every push gated on `watched` (never fight the freeze); damage on adjacency
  is vanilla leap via L1 — no kit. `spider_zombie` = pincer (wrap + anvil).
- **Baby family (WP4):** harass darts through movement `dartPlan` (burst
  tier); gap routing via `gapFits`; `baby_zombie_spider` mounts via `ride`
  when available, **degrades to solo raid** when not (interop-flag branch,
  both paths tested). Never spawn/convert (R2/R3) — the strats read
  `MobState.variant` only.
- **Remaining v1.1 (WP5):** `zombie_skeleton_skeleton` crossfire (±15°,
  stagger 6t via M2 `crossfireOffset`); `zombie_zombie` +
  `zombie_skeleton_spider` anvil family (body-block steers the player **away
  from open space** — direction asserted); `creeper_creeper` double fuse;
  `skeleton_skeleton` overwatch rotation (alternating volleys); the 5-mob set
  plays `zombie_zombie_skeleton_skeleton_creeper` (*anvil_storm*) and
  `spider_zombie_skeleton_skeleton_creeper` (*full_web*); `full_squad`
  composite finale (funnel → crossfire → terrain finisher: trapdoor on
  lava/ledge, airburst on open sky; any step break ⇒ regroup ⇒ next-best).

## Acceptance (M4)

- [ ] Registry append-only; **catalog count = 32** (gate lock test).
- [ ] Weight bands ordered solo < pair < triple < set play < composite.
- [ ] Every step: advance OR break OR timeout — no deadlock (loop law).
- [ ] Steps touch the world only via `ctx.ops` (grep: no entity access).
- [ ] Prime-after-anchor for every priming strat (ops `order` log).
- [ ] Enderman builds reverse exactly on `onExit`; no `place` while observed.

## M4 implementation notes (landed)

- **Composition gate (`strat/composition.ts`):** roles alone stopped being
  sufficient when M4 added `flank`/`utility` collisions (spider vs baby
  zombie both flank). `candidates()` now also matches the key's type/variant
  multiset against the squad: `compositionOf` parses keys (`baby_zombie` is
  one token; `dummy`/`full_squad` are role-gated ⇒ null; unknown segments
  fail open), variant is part of the composition (adult strats reject baby
  members and vice versa). A lone spider can no longer commit `baby_zombie`.
- **`enderman_squad` roles corrected to `["utility","shield","range"]`** —
  design/05: front duo (zombie/skeleton bait) + enderman builder. A lone
  enderman commits `enderman_solo`, never `enderman_squad`.
- **Exit paths never orphan a build (M4 gate law):** `brain/lifecycle.ts`
  (split from `loop.ts`) routes every dissolve through `dissolveWithExit` —
  the current step's `onExit` (exact-reverse teardown) runs BEFORE the squad
  disappears; `sweepDisabled(ops?)` tears down all builds on the kill
  switch. `buildledger` gained owner meta (`{type, squadId}`) +
  `findBuildUid`; `buildrun.teardownSquadBuild` is the dead-builder
  fallback: an enderman that dies mid-build still reverses its build via
  `onExit` (member lookup fails ⇒ ledger lookup by squad+type).
- **Registry:** 23 keys appended in append-only order (index = tie-break);
  catalog-count gate test pins **32**.
