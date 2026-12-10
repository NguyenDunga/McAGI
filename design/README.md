# design/ — Spec Index

The `design/` folder owns *how* the pack works. `OUTLINE.md` (repo root) owns *what*
and settles decisions; code implements the specs; disputes resolve upward, never
sideways (00 §"Rules for these specs").

## Reading order

1. `../OUTLINE.md` — pitch, feature list, decision index. Never contradicted.
2. `00-overview.md` — philosophy, hard rules, stack rationale.
3. `01-architecture.md` — repo layout, dependency rules, scheduler, entrypoints.
4. `02-state-config.md` — state model, config schema, tier presets, commands.
5. `03-primitives.md` — the five levers L1–L5, solvers, shared contracts.
6. `04-squad-brain.md` — squad detection, state machine, scoring, commit loop.
7. `11-types.md` — canonical cross-module types & naming (read before any code).
8. `12-step-runner.md` — step lifecycle runtime: policies, dispatch, budgets.
9. `05-strat-catalog.md` — all 32 v1 strats, steps, break conditions.
10. `06-mob-files.md` — per-mob modules, baby-zombie variant profile.
11. `07-enderman-boxing.md` — building patterns + plausibility rules.
12. `09-movement.md` — movement catalog, path policies, guards.
13. `10-adaptation.md` — observe → tags → PlayerBonus → reactive quirks.
14. `13-telemetry.md` — event schema, boring-death metric, M5 weight decay.
15. `14-failure-modes.md` — fail-open doctrine: never crash, never deadlock.
16. `15-terrain-warfare.md` — structures, demolition, block theft, reachability, anti-camp.
17. `16-strat-expansion.md` — catalog v1.2: siege/triple keys + step upgrades.
18. `17-library-audit.md` — static API audit of KubeJS/ProbeJS/Fabric (.bin/ evidence).
19. `18-gap-resolutions.md` — every audit gap resolved against 1.21.1 bytecode.
20. `19-multiplayer.md` — multiplayer co-op: engagement groups, focus/coverage, engagement map, group rules.
21. `20-operator-console.md` — in-game operator console: `/mcagi` subcommand surface, help/onboarding, capture bus, scenario verify engine.
22. `08-perf-testing.md` — budgets, arena, milestones M0–M5.
22. `VERIFY.md` — consolidated M0 in-game proof checklist (#1–#18).

## Doc ownership map

| File | Owns |
|---|---|
| `00-overview.md` | Philosophy, hard-rule rationale, stack |
| `01-architecture.md` | Runtime layout, scheduler, entrypoints, dependency rules |
| `02-state-config.md` | State model, config schema, tier presets, /mcagi commands |
| `03-primitives.md` | The five levers (L1–L5) + solver math + shared contracts |
| `04-squad-brain.md` | Squad detection, commit loop, scoring |
| `05-strat-catalog.md` | Every v1 strat, steps, break conditions |
| `06-mob-files.md` | Per-mob module APIs + baby variant profile |
| `07-enderman-boxing.md` | Boxing/build patterns + plausibility rules |
| `08-perf-testing.md` | Budgets, arena, milestones |
| `09-movement.md` | Movement catalog, path policies, guards |
| `10-adaptation.md` | Player/environment adaptation: tags, PlayerBonus, quirks |
| `11-types.md` | ⭐ Canonical shared types & naming conventions |
| `12-step-runner.md` | Step lifecycle runtime: policies, role binding, dispatch |
| `13-telemetry.md` | Event log schema, boring-death metric, weight decay |
| `14-failure-modes.md` | Fail-open doctrine, watchdogs, self-heal rules |
| `15-terrain-warfare.md` | Structure probes, demolition ladder, pickup rules, reachability, anti-camp, plunging fire |
| `16-strat-expansion.md` | Catalog v1.2: 8 new keys + step upgrades to v1.1 strats |
| `17-library-audit.md` | Library capability audit: lever-by-lever API paths, event mapping, risk register, platform decision |
| `18-gap-resolutions.md` | Gap resolutions: native paths verified at bytecode level, promotions, reflection doctrine |
| `19-multiplayer.md` | Engagement groups, focus/coverage targeting, engagement map, group rules |
| `20-operator-console.md` | In-game operator console: `/mcagi` subcommand surface (spawn/prep/clear macros, help/onboarding, scenario run/verify engine, error inspection), capture bus, safety rails |
| `VERIFY.md` | M0 behavioral proofs checklist (#1–#18) |

## Conventions

- **Numbering is stable** — a doc is edited in place, never renumbered; new
  topics get the next free number.
- **Self-contained** — every spec reads standalone except `OUTLINE.md`, which is
  deliberately the only index ("what"). Cross-references use `NN-*.md` shortnames.
- **One owner per topic** — if two docs seem to overlap, the doc that *owns* the
  topic wins (09 wins movement detail over 03 L4; 11 wins type shape over all).
- **Decision changes** — settled decisions get a line in `OUTLINE.md`'s decision
  index *and* an edit to the owning doc, in the same change.
