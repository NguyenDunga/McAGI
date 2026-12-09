# M3 Plans — Artillery Strats

M3 (`design/08`): creepers become ammunition — L5 fuse, real terrain scan,
launch/airburst/trapdoor family. Paired plan/test docs land beside each
module as its WP starts (`CONVENTIONS.md`); this README is the index.
Status ledger: `MILESTONES.md` (root).

**Entry:** M2 closed (ops seam live, volleys firing, fling solver built in
`primitives/motion.ts`). Artillery strats execute through the same `EntityOps`
seam — nothing new is invented here except L5 and terrain.

**Plans landed (M3 opened):** `primitives/fuse.plan.md` + `fuse.test.md` (WP1),
`terrain/terrain.plan.md` + `terrain.test.md` (WP2), M3 sections appended to
the `mobs/` and `strat/` plan/test pairs (WP3/WP4). Harness changes (L5
`spyOps`, counting `fakeProbe`) land with WP1/WP2.

## Work packages (order & dependencies)

| WP | Module | Plan doc (at WP start) | Delivers |
|---|---|---|---|
| WP1 | `primitives/fuse.ts` | `primitives/fuse.plan.md` | L5: `prime` (`setSwellDir(1)` + NBT `Fuse` length via `mergeNbt` — #3b-proven), `defuse` (swell 0 = abortable feint, 15 §8), `charge` (NBT `powered`; tier ≥4 gate). Default fuse = vanilla 30t; choreography-staggered strikes fallback (18 §2 ladder) |
| WP2 | `terrain/` (new) | `terrain/terrain.plan.md` | Real `TerrainBonus`: ≤40 spot probes per squad (08 budget), at squad creation + commit only, never in-step; fills the fields scoring already reads |
| WP3 | `mobs/creeper.ts` | appended `mobs.plan.md` | Inert-ammunition behavior: zero movement API; `hesitation` quirk stub (tiers ≤2); `busy=true` in flight (launcher sets, land/explode clears) |
| WP4 | `strat/` | appended `strat.plan.md` | `creeper` (lurker — cornered hiss = boring-death fallback, only when nothing better is executable); `zombie_creeper` (launch vs trapdoor by `lavaNear`/`ledgeNear`); `skeleton_creeper` (airburst + line-clear); `skeleton_skeleton_creeper` (double boost bomb); `skeleton_zombie_creeper` (air bomb — mortar profile) |
| WP5 | tests | per-module `.test.md` | Fling fit pass vs arena telemetry; terrain-bonus math; strat lifecycle via harness; carve = **expected volume, never shape** (#14) |

## Laws (must not break)

- **Inert ammunition:** L4 never walks a creeper; only striker
  motion-at-impact moves one. Primed = 100% vanilla-stationary; any blast
  doubles as ally boost pad.
- **No reflection** (18 §1): NBT/native only; blocked paths degrade to named
  fallbacks, never crash (14).
- `mobGriefing` respected automatically; griefing-off ⇒ rescore around it.
- Squad keeps pressuring while the fuse burns — stationary fuse is the anchor.

## Gate

- [x] `npm run build` ✓ · `npm test` ✓ (new suites green; size rule) — 145/145, 2026-12-10.
- [ ] Arena: launch + trapdoor + airburst observed once each; fling arrival
      within ±2t of solver prediction in-game.
- [ ] Terrain scan ≤ 08 budget (≤40 probes, no chunk loads) — probe-count
      lock is in `terrain.test.ts`; the live budget check is arena.
- [ ] `MILESTONES.md` results line; `OUTLINE.md` line if settled moved.

## Results (append-only)

- **2026-12-10 — code gate passed.** Build ✓ · 145/145 tests. L5 seam +
  `fuse.ts`, `terrain/` scanner, `mobs/creeper.ts`, five artillery strats
  (registry 9 keys), harness L5 `spyOps` + `order` log + `fakeProbe`.
  Review fix: `skeleton_skeleton_creeper` boost2 = clamp-safe short-horizon
  correction (full-arrival re-solve goes unreachable as the fuse burns).
  Arena gates open (T1/T2 residues: swell AI-gate, ±2t arrival, NBT fuse
  live, charge #3c, carve volume).