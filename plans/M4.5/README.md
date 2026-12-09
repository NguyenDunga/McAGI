# M4.5 Plans — Siege & Triples (catalog v1.2)

M4.5: terrain warfare (design/15) + the 8 siege/triple keys (design/16) +
step upgrades to six v1.1 strats. Catalog reaches **40 (v1.2)** here.
Paired plan/test docs land beside each module as its WP starts; this README
is the index. Status ledger: `MILESTONES.md` (root).

**Entry:** M4 closed — all 32 v1.1 strats executable; terrain scan live;
enderman pickup machinery (#13) available.

## Work packages (order & dependencies)

| WP | Module | Plan doc (at WP start) | Delivers |
|---|---|---|---|
| WP1 | `terrain/structure.ts` | `terrain/structure.plan.md` | `StructureProbe`: house/tower/pit reads, doorCells, breachable faces (stone-tier survives default power — #14 carve table); feeds candidate gating |
| WP2 | `terrain/reach.ts` | `terrain/reach.plan.md` | `ReachClass` solver: reachability classes gate strat candidates (no strat commits into geometrically unreachable play); **bridge rung** (15 §3: composition/geometry/attention gates + tick-cost estimate — sky-base/moat targets); wall-clear arc rule (#15 fit) |
| WP3 | `mobs/enderman.ts` upgrade | appended `mobs.plan.md` | Block **pickup/reclamation** (15 §4): whitelist ∩ 4-block reach, 1 per 4t, one held, vanilla sight-deterrence drop; stolen blocks feed reclamation (tomb from its own wall) |
| WP4 | `strat/` siege steps | appended `strat.plan.md` | Chain-breach + breach-mouth funnel steps (15 §3); anti-camp ladder: breach → plunge → seal-out → bait-out (*waiting is never a strat*); plunging fire: high volley arc = siege fire, cover converts to `plungeValue`/`siegeValue`, never free (15 §7) |
| WP5 | `strat/` v1.2 keys | appended `strat/strat.plan.md` | Triple forms: `zombie_zombie_zombie`, `skeleton_skeleton_skeleton`, `spider_spider_spider`, `creeper_creeper_creeper`; siege keys: `skeleton_creeper_creeper`, `spider_creeper_creeper`, `zombie_creeper_creeper`, `enderman_spider`; step upgrades to the six v1.1 strats (16) |
| WP6 | tests | `tests/reachability.md` suite + per-module `.test.md` | Reachability suite (pure solver over probe fixtures); structure-probe fixtures; plausibility extended for pickup; lifecycle per new key |

## Laws (must not break)

- **Misdirection by truth** (15 §8): no fake cues ever — no phantom sounds,
  no NBT lies; misdirection is real actions arranged.
- SetBlock/plausibility rules unchanged by siege work (07 still owns them).
- Plunging fire never targets through unbreakable beds — solver respects the
  breachable table, not hope.

## Gate

- [ ] `npm run build` ✓ · `npm test` ✓ (reachability + structure suites
      green; size rule).
- [ ] Catalog-count test: **40** keys (v1.2 parity).
- [ ] Arena: breach → plunge → seal-out observed once end-to-end; no arrows
      stuck in wall geometry (#15).
- [ ] `MILESTONES.md` results line; `OUTLINE.md` line if settled moved.