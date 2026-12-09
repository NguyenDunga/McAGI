# M1 Plans — Brain Core

Paired plan/test docs for M1 (`design/08`: state + config + `/mcagi`, tick
stagger, squad detection/ids/cap, commit loop with one dummy strat, vitest).
**Each pair lives beside its module code** —
`kubejs/server_scripts/mcagi/<module>/<module>.plan.md` + `<module>.test.md`
(+ `<module>.test.ts`). This README is the milestone index only.

| Module folder | Code                                     | Test doc → suite                       |
| ------------- | ---------------------------------------- | -------------------------------------- |
| `state/`      | `state.ts` + `../strat/_types.ts`        | `state.test.md` → `state.test.ts`      |
| `config/`     | `config.ts`                              | `config.test.md` → `config.test.ts`    |
| `strat/`      | `index.ts` + `dummy.ts`                  | `strat.test.md` → `strat.test.ts`      |
| `brain/`      | `index/detect/roles/scoring/loop/ctx.ts` | `brain.test.md` → `brain.test.ts`      |
| `tick/`       | `tick.ts`                                | `tick.test.md` → `tick.test.ts`        |
| `main/`       | `main.ts` (pending typings)              | `main.test.md` → arena run (no vitest) |

## Rules binding every plan

- **Purity:** `main.ts` is the only KubeJS importer; everything else is pure
  functions over injected state → vitest runs without a server.
- **Size limits:** files ≤120 lines, functions ≤60 lines (`scripts/check-limits.mjs`,
  runs on `npm run build` / `dev`). Writing conventions for source, type
  modules, tests, and plan docs: **`CONVENTIONS.md`** (repo root).
- **Types:** `design/11` canon + placement table; no cycles — `state.ts`
  imports nothing from brain layers.
- **Out of M1:** L1–L5 primitives, movement, adaptation, engagement map (19;
  fields exist, never set), real strats, telemetry weight decay (log-only).

## Harness (`tests/harness.ts` — fixtures, no own test doc)

`makeMob(type, variant?, opts?)` · `makeSquad(mobs[], target)` (leader =
lowest uid, role-preference bindings) · `makePlayer(opts?)` · `stepClock(n)` ·
`mulberry32` · `runPhases(squad, n)`. Deterministic; randomness explicit.
Full spec: `tests/harness.md`.

## Order & gate

`state → config → strat → brain → tick → main`; tests written alongside each
module (all unblocked; main = arena only, needs dev-instance + real typings).
Gate: `npm run build` ✓ · `npm test` green ✓ · arena run ✓ · decision-log line
in `OUTLINE.md` if anything settled changed.
