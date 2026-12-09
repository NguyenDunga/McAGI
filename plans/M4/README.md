# M4 Plans — Utility Strats

M4 (`design/08`): the rest of the cast — enderman boxing, spider wrap, baby
raiders, set plays, `full_squad` composite. The catalog reaches **32 (v1.1)**
here. Paired plan/test docs land beside each module as its WP starts; this
README is the index. Status ledger: `MILESTONES.md` (root).

**Entry:** M3 closed — terrain bonuses non-zero (boxing/wrap score against
real terrain) and the creeper family executable (composites need every
member family working).

**Plans landed (M4 opened):** `movement/movement.plan.md` + `movement.test.md`
(WP1 module pair; harness gains `mockWorld`), M4 sections appended to the
`mobs/` and `strat/` plan/test pairs (WP2–WP5). `tests/plausibility.md`,
`tests/movement.md`, `tests/ghosting.md` fold into the module pairs
(module-folder convention).

## Work packages (order & dependencies)

| WP | Module | Plan doc (at WP start) | Delivers |
|---|---|---|---|
| WP1 | `movement/` | `movement.plan.md` + `movement.test.md` — **landed** (module pair; per-file specs exist) | Caller catalog over raw L4 (design/09): parkour (jump-on-demand choreography), strafe, orbit slots, wall-climb validation, per-step path policies (MANUAL/STEERED/VANILLA) with write-order proofs (#8) and terrain suicide guards (lava/ledges — never combat damage). **Code landed** — 8 files + 32-test suite |
| WP2 | `mobs/enderman.ts` + `strat/enderman_*` | `mobs.plan.md` M4 section + `strat.plan.md` M4 section — **landed** | Boxing under plausibility rules (design/07): `setBlock` whitelist ∩ nearby, reach chains, exact-reverse build order; suspends when observed (crosshair > 0.95 @ 16). Strats: `enderman_solo`, `enderman_squad`, `enderman_creeper`, `enderman_zombie`, `enderman_skeleton` (`enderman_spider` is **v1.2 / M4.5** — design/05 v1.2 note; not in the 32). **Code landed** — build stack + lifecycle gate law |
| WP3 | `mobs/spider.ts` + `strat/spider*` | `mobs.plan.md` section — **code landed** | Wrapper: `gazeLurk` **no-op by design** (never fight the vanilla freeze); opposite orbit slots at ≥2 spiders; vanilla leap on adjacent. Strats: `spider`, `spider_spider`, `spider_skeleton`, `spider_creeper`, `spider_zombie` |
| WP4 | baby profile + strats | appended `mobs.plan.md` — **code landed** | Raider (`roles: ['flank','shield','any']`): harass dart/screen, gap routing (0.3×0.975), decoy jitter-orbit, `ride` jockey (#7-proven; degrade to solo harass). Strats: `baby_zombie`, `baby_zombie_spider`, `baby_zombie_skeleton`, `baby_zombie_zombie`, `baby_zombie_creeper`. **Never spawn or convert** (R2/R3) |
| WP5 | remaining v1.1 keys | appended `strat/strat.plan.md` M4 section — **landed** | `zombie_skeleton_skeleton` (crossfire ±15°, stagger 6t — uses M2 `crossfireOffset`), `zombie_zombie` (anvil), `creeper_creeper`, `skeleton_skeleton` (overwatch rotation), `zombie_zombie_skeleton_skeleton_creeper`, `zombie_skeleton_spider` (anvil funnel), `spider_zombie_skeleton_skeleton_creeper`; set plays `anvil_storm`, `full_web`; composite `full_squad` |
| WP6 | tests | folded into the module pairs — **landed** | Plausibility cases (07: whitelist, reach chains, build order) in `mobs.test.md`; movement + ghosting suites in `movement.test.md`; lifecycle per new strat in `strat.test.md` |

## Laws (must not break)

- Enderman `setBlock` **only** under 07 plausibility rules — every build
  order reverses exactly on `onExit` (12/14).
- Spiders never fight gaze-freeze; stealth = positioning only (R3).
- `movement/` never imports `strat/`/`mobs/`; steps set path policies only in
  `onEnter`/`onExit` — `run()` policy-setting is a spec violation (12).

## Gate

- [x] `npm run build` ✓ · `npm test` ✓ (214/214 — plausibility + movement +
      ghosting cases green inside the module pairs; size rule).
- [x] Catalog-count test: **32** keys reachable via `candidates()` (v1.1).
- [ ] Arena: one set play per family observed (box, wrap, anvil, raid,
      composite finale); enderman builds reverse cleanly on break.
- [x] `MILESTONES.md` results line; `OUTLINE.md` line if settled moved
      (bridge-rung decision landed pre-implementation).