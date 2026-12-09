# M1 Plans — Brain Core

Paired plan/test docs for M1 (`design/08`: state + config + `/mcagi`, tick
stagger, squad detection/ids/cap, commit loop with one dummy strat, vitest).

| Plan             | Module                              | Test doc         | Lands as                    |
| ---------------- | ----------------------------------- | ---------------- | --------------------------- |
| `state.plan.md`  | `state.ts` + `strat/_types.ts`      | `state.test.md`  | `tests/state.test.ts`       |
| `config.plan.md` | `config.ts`                         | `config.test.md` | `tests/config.test.ts`      |
| `strat.plan.md`  | `strat/index.ts` + `strat/dummy.ts` | `strat.test.md`  | `tests/strat.test.ts`       |
| `brain.plan.md`  | `brain/` (split folder)             | `brain.test.md`  | `tests/commit-loop.test.ts` |
| `tick.plan.md`   | `tick.ts`                           | `tick.test.md`   | `tests/tick.test.ts`        |
| `main.plan.md`   | `main.ts`                           | `main.test.md`   | arena run (no vitest)       |

## Rules binding every plan

- **Purity:** `main.ts` is the only KubeJS importer; everything else is pure
  functions over injected state → vitest runs without a server.
- **Size:** files ≤120 lines, functions ≤60 lines (`scripts/check-limits.mjs`,
  runs on `npm run build` / `dev`).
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
