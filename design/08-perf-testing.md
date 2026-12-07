# 08 — Performance, Testing & Milestones

## Performance budget

The JS↔Java boundary is the main cost; the rule is **batch and cache** — never
re-look-up entities by id in hot paths, cache refs at join (01-*.md).

| Work | Frequency | Budget |
|---|---|---|
| L1 force-target pass | every tick, executing squads only | one pass over active mobs; ≤0.1ms @ 40 mobs |
| Brain pass (phase group) | every 4t | ≤0.3ms per phase @ 10 squads |
| Squad rescan | every 40t | selector-only TS loop; ≤0.2ms |
| Rescore (per squad) | every `rescoreInterval` | cached TerrainBonus; ≤0.5ms |
| Terrain scan (full) | squad creation + strat commit only | ≤40 spot block-probes, no chunk loads |
| Arrow flight | on step only | solver + spawn; arrows despawn vanilla |

- No chunk-heavy loops, no `forceload`-equivalents, no per-tick entity iteration
  outside the single `state.mobs` pass.
- **Perf gate (after M2):** 20-mob arena combat; if KubeJS script overhead
  exceeds ~10% of tick budget, open the companion-mod hatch (tiny Fabric mod for
  hot loops only — OUTLINE decision: perf hatch).

## Test arena (`dev-instance`)

Superflat-adjacent world with: open field · wall + cliff (ledge/lava) · cave with
ceiling · water channel · obsidian floor patch (trapdoor negative case) ·
configurable spawn pads per composition (1–12 mobs). Debug overlay: `/mcagi dump`
shows per-squad state/strat/score/step live.

## Tests (vitest, no game required)

- `solveBallistics` / `fling` — fit against M0 flight telemetry; regression-locked.
- Commit loop — scoring determinism, break/regroup transitions, leader transfer,
  dissolve-on-no-LOS (state machine is pure logic over mock state).
- Scoring — bonus math, tie-breaks, whiff penalties.
- Plausibility rules (07) — whitelist filtering, reach chains, build order.

## VERIFY list (M0, in-game)

Most "field name" risks are answered by the ProbeJS typings dump itself; these
are the *behavioral* proofs:

1. KubeJS release exists for the target MC on Fabric (pin latest; note gaps).
2. `setTarget` via interop forces cross-species chase (zombie → creeper) — the
   foundational L1 proof.
3. Creeper fuse write + `setCharged` behave as typed (prime → explode; charge →
   bigger blast) — read exact names from typings, confirm once in-game.
4. Arrow telemetry: 100 logged test flights → fit L2 solver constants.
5. Enderman pickable whitelist confirmed against current game code; hardcoded in
   `config.ts`.

## Milestones

- **M0 — Environment & levers proof**: dev instance (Fabric+KubeJS+ProbeJS);
  typings dumped; TS project scaffolds against them; throwaway script proves
  VERIFY #2–#4; telemetry harness live.
- **M1 — Brain core**: `state.ts` + config + `/mcagi` commands; tick stagger;
  squad detection/ids/cap; commit loop with one dummy strat; vitest loop tests.
- **M2 — Soft-command strats**: `zombie`, `skeleton`, `zombie_skeleton` (L1/L2/L3/L4
  wired); ballistic solver fit; **perf gate test** → companion-mod decision.
- **M3 — Artillery strats**: L5 primitives; `creeper`, `zombie_creeper`
  (launch/trapdoor), `skeleton_creeper` (airburst/line-clear); terrain bonuses.
- **M4 — Utility strats**: enderman semi-cheat (07-*.md); `enderman_solo`,
  `spider` wrapper, `enderman_squad`, `full_squad`.
- **M5 — Polish**: telemetry weight-tuning (kill boring deaths statistically);
  tier-5 stress (12-mob squads); README + config docs; release as modpack instance.

Every milestone ends with: arena run, typecheck clean, tests green, decision-log
line in OUTLINE if anything settled changed.