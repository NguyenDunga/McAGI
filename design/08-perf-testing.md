# 08 — Performance, Testing & Milestones

## Performance budget

The JS↔Java boundary is the main cost; the rule is **batch and cache** — never
re-look-up entities by id in hot paths, cache refs at join (01-*.md).

| Work | Frequency | Budget |
|---|---|---|
| L1 force-target pass | every tick, executing squads only | one pass over active mobs; ≤0.1ms @ 40 mobs |
| Brain pass (phase group) | every 4t | ≤0.3ms per phase @ 10 squads |
| Squad rescan | every 40t | selector-only TS loop; ≤0.2ms |
| Group clustering + map deal (19) | every rescan (40t) | O(P²) @ P ≤ 20 + deal; ≤0.1ms |
| Assignee LOS polls (19) | every 20t per pin | ≤0.05ms per squad |
| Rescore (per squad) | every `rescoreInterval` | cached TerrainBonus; ≤0.5ms |
| Terrain scan (full) | squad creation + strat commit only | ≤40 spot block-probes, no chunk loads |
| Arrow flight | on step only | solver + spawn; arrows despawn vanilla |

- No chunk-heavy loops, no `forceload`-equivalents, no per-tick entity iteration
  outside the single `state.mobs` pass.
- **Perf gate (after M2):** 20-mob arena combat; if KubeJS script overhead
  exceeds ~10% of tick budget, open the companion-mod hatch (tiny NeoForge mod for
  hot loops only — OUTLINE decision: perf hatch).

## Test arena (`dev-instance`)

Superflat-adjacent world with: open field · wall + cliff (ledge/lava) · cave with
ceiling · water channel · obsidian floor patch (trapdoor negative case) ·
configurable spawn pads per composition (1–12 mobs). Debug overlay: `/mcagi dump`
shows per-squad state/strat/score/step live. Multiplayer pass (M1+): ≥2 real
clients over LAN — the arena proves engagement behavior, not just solo geometry
(VERIFY #17–18).

## Tests (vitest, no game required)

- `solveBallistics` / `fling` — fit against M0 flight telemetry; regression-locked.
- Commit loop — scoring determinism, break/regroup transitions, leader transfer,
  dissolve-on-no-LOS (state machine is pure logic over mock state).
- Scoring — bonus math, tie-breaks, whiff penalties.
- Plausibility rules (07) — whitelist filtering, reach chains, build order.
- Ghosting drift-cancel (03) — teammate-push deltas removed from intended
  velocity; formation geometry holds under simulated push noise.
- Engagement (19) — clustering chains, deal/release determinism, GroupBonus
  math, refocus transitions (`tests/engagement.md`).

## VERIFY list (M0, in-game)

Most "field name" risks are answered by the ProbeJS typings dump itself; these
are the *behavioral* proofs:

1. Pinned stack boots: NeoForge · MC 1.21.1 · KubeJS 2101.7.x · ProbeJS 8.0.3 (17 §7 decision; note any API gaps).
2. `setTarget` via interop forces cross-species chase (zombie → creeper) — the
   foundational L1 proof.
3. Creeper fuse write + `setCharged` behave as typed (prime → explode; charge →
   bigger blast) — read exact names from typings, confirm once in-game.
4. Arrow telemetry: 100 logged test flights → fit L2 solver constants.
5. Enderman pickable whitelist confirmed against current game code; hardcoded in
   `config.ts`.
6. Teammate collision: find a KubeJS/interop way to stop squad members pushing
   each other (or measure drift for the drift-cancel fallback, 03-*.md);
   confirm `jump` (velocity write) on a vanilla zombie reads as parkour.
7. Baby zombie: read `IsBaby` from typings at join; `startRiding` interop for
   the spider-jockey mount (06-*.md `ride`) — verify + confirm the jockey
   renders/behaves vanilla.

## Milestones

- **M0 — Environment & levers proof**: dev instance (NeoForge+KubeJS+ProbeJS);
  typings dumped; TS project scaffolds against them; throwaway script proves
  VERIFY #2–#4; telemetry harness live.
- **M1 — Brain core**: `state.ts` + config + `/mcagi` commands; tick stagger;
  squad detection/ids/cap; commit loop with one dummy strat; vitest loop tests.
- **M2 — Soft-command strats**: `zombie`, `skeleton`, `zombie_skeleton` (L1/L2/L3/L4
  wired; skeleton double/triple volleys fit); ballistic solver fit; **perf
  gate test** → companion-mod decision.
- **M3 — Artillery strats**: L5 primitives; `creeper`, `zombie_creeper`
  (launch/trapdoor), `skeleton_creeper` (airburst/line-clear),
  `skeleton_skeleton_creeper` (double boost bomb), `skeleton_zombie_creeper`
  (air bomb); terrain bonuses.
- **M4 — Utility strats**: enderman semi-cheat (07-*.md); `enderman_solo`,
  `spider` wrapper, `enderman_squad`, `full_squad`; spider/anvil family
  (`spider_spider`, `spider_skeleton`, `spider_creeper`, `zombie_zombie`,
  `creeper_creeper`, `zombie_skeleton_spider`, `zombie_skeleton_creeper`,
  `spider_zombie`); baby zombie variants (`baby_zombie`, `baby_zombie_spider`
  jockey, `baby_zombie_skeleton`, `baby_zombie_zombie`, `baby_zombie_creeper`);
  volley archer strats (`skeleton_skeleton`, `enderman_skeleton`);
  enderman set strats (`enderman_creeper`, `enderman_zombie`);
  the 5-mob set plays (`anvil_storm`, `full_web`) alongside `full_squad`.
- **M4.5 — Siege & triples (v1.2):** StructureProbe + ReachClass solver (15);
  chain-breach/funnel steps; enderman pickup/reclamation (VERIFY #13);
  the 8 v1.2 keys (16); plunging-fire solver rule (VERIFY #15).
- **M5 — Polish**: telemetry weight-tuning (kill boring deaths statistically);
  tier-5 stress (12-mob squads); README + config docs; release as modpack instance.

Every milestone ends with: arena run, typecheck clean, tests green, decision-log
line in OUTLINE if anything settled changed.