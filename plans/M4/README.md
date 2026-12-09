# M4 Plans — Utility Strats

M4 (`design/08`): the rest of the cast — enderman boxing, spider wrap, baby
raiders, set plays, `full_squad` composite. The catalog reaches **32 (v1.1)**
here. Paired plan/test docs land beside each module as its WP starts; this
README is the index. Status ledger: `MILESTONES.md` (root).

**Entry:** M3 closed — terrain bonuses non-zero (boxing/wrap score against
real terrain) and the creeper family executable (composites need every
member family working).

## Work packages (order & dependencies)

| WP | Module | Plan doc (at WP start) | Delivers |
|---|---|---|---|
| WP1 | `movement/` | per-file plans (`core`, `parkour`, `orbit`, `climb`, `locomotion`, `pathpolicy`, `guards` — specs exist as `.md`) | Caller catalog over raw L4 (design/09): parkour (jump-on-demand choreography), strafe, orbit slots, wall-climb validation, per-step path policies (MANUAL/STEERED/VANILLA) with write-order proofs (#8) and terrain suicide guards (lava/ledges — never combat damage) |
| WP2 | `mobs/enderman.ts` + `strat/enderman_*` | `mobs.plan.md` section + `strat/enderman.plan.md` | Boxing under plausibility rules (design/07): `setBlock` whitelist ∩ nearby, reach chains, exact-reverse build order; suspends when observed (crosshair > 0.95 @ 16). Strats: `enderman_solo`, `enderman_squad`, `enderman_creeper`, `enderman_zombie`, `enderman_spider`, `enderman_skeleton` |
| WP3 | `mobs/spider.ts` + `strat/spider*` | `mobs.plan.md` section | Wrapper: `gazeLurk` **no-op by design** (never fight the vanilla freeze); opposite orbit slots at ≥2 spiders; vanilla leap on adjacent. Strats: `spider`, `spider_spider`, `spider_skeleton`, `spider_creeper`, `spider_zombie` |
| WP4 | baby profile + strats | appended `mobs.plan.md` | Raider (`roles: ['flank','shield','any']`): harass dart/screen, gap routing (0.3×0.975), decoy jitter-orbit, `ride` jockey (#7-proven; degrade to solo harass). Strats: `baby_zombie`, `baby_zombie_spider`, `baby_zombie_skeleton`, `baby_zombie_zombie`, `baby_zombie_creeper`. **Never spawn or convert** (R2/R3) |
| WP5 | remaining v1.1 keys | appended `strat/strat.plan.md` | `zombie_skeleton_skeleton` (crossfire ±15°, stagger 6t — uses M2 `crossfireOffset`), `zombie_zombie` (anvil), `creeper_creeper`, `zombie_zombie_skeleton_skeleton_creeper`, `zombie_skeleton_spider` (anvil funnel), `spider_zombie_skeleton_skeleton_creeper`; set plays `anvil_storm`, `full_web`; composite `full_squad` |
| WP6 | tests | per-module `.test.md` | Plausibility suite (07: whitelist, reach chains, build order); movement suite (guards never permit combat-damage suicide); ghosting drift-cancel suite (03); lifecycle per new strat |

## Laws (must not break)

- Enderman `setBlock` **only** under 07 plausibility rules — every build
  order reverses exactly on `onExit` (12/14).
- Spiders never fight gaze-freeze; stealth = positioning only (R3).
- `movement/` never imports `strat/`/`mobs/`; steps set path policies only in
  `onEnter`/`onExit` — `run()` policy-setting is a spec violation (12).

## Gate

- [ ] `npm run build` ✓ · `npm test` ✓ (plausibility + movement + ghosting
      green; size rule).
- [ ] Catalog-count test: **32** keys reachable via `candidates()` (v1.1).
- [ ] Arena: one set play per family observed (box, wrap, anvil, raid,
      composite finale); enderman builds reverse cleanly on break.
- [ ] `MILESTONES.md` results line; `OUTLINE.md` line if settled moved.