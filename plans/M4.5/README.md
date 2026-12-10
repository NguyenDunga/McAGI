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

- [x] `npm run build` ✓ · `npm test` ✓ (reachability + structure suites
      green; size rule). *(2026-12-10: 271 tests (excl. the concurrent devops WIP) — structure 12, reach 14,
      reclaim 7, strat M4.5 +13; tsgo clean.)*
- [x] Catalog-count test: **40** keys (v1.2 parity) — gate lock moved
      32 → 40; append-only order lock extended (triples → siege keys after
      `full_squad`). CLI FALLBACK schema (`tools/cli/transport/schema.mjs`)
      synced in the same change.
- [ ] Arena: breach → plunge → seal-out observed once end-to-end; no arrows
      stuck in wall geometry (#15).
- [ ] `MILESTONES.md` results line; `OUTLINE.md` line if settled moved.

## Results (append)

- **2026-12-10 — M4.5 implemented — code-complete.** WP1 `terrain/structure.ts`
  (≤16-probe StructureProbe: faces/roof/doors/breachability/thickness; `BlockSample.id`
  optional, unknown ⇒ conservative not-soft; `config.SOFT_BLOCKS` table).
  WP2 `terrain/reach.ts` (closed ReachClass ladder over cached reads; bridge
  rung composition/geometry/buried gates; `ReachKit` + `ScanInput.origin/kit`).
  WP3 `mobs/reclaim.ts` (whitelist ∩ 4-block reach, ≤1/4t, one held block,
  deterrence drop, bounded reclaimPlan). WP4 `strat/siege.ts` (ladderRung,
  faceAim/oppositeFaceAim, sealCells, funnelCenter) + 16 step-upgrades to
  solo creeper / spider_creeper / zombie_skeleton / full_squad (all gated on
  `structure !== null` — default behavior untouched). WP5: 8 keys appended —
  **catalog 40, gate test pins it**; registry array split to `strat/catalog.ts`
  (size rule), cached-read shapes to `state/reads.ts`. WP6: structure/reach/
  reclaim suites + M4.5 strat section (siegeTerms scoring pairing included);
  `tests/reachability.md` design cases folded into `terrain/reach.test.md`.
  Scan order re-prioritized ring → structure → column → lane (the 40-probe
  budget degrades `coverInLane` first — structure gates commits).
  **Deferred (recorded):** the six-strat chain-breach/reclaim/decomposition
  upgrades that need live probe-watching or `builderTag` (M5); enderman
  native carry (`getCarriedBlock`, 18) — ledger is the headless truth;
  arena gate (breach → plunge → seal-out).