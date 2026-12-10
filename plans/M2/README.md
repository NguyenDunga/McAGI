# M2 Plans — Soft-command strats

M2 (`design/08`): `zombie`, `skeleton`, `zombie_skeleton` strats with L1–L4
primitives wired. Paired plan/test docs live beside each module
(`CONVENTIONS.md`); this README is the milestone index, work-package order,
and the gate list. Status ledger: `MILESTONES.md` (root).

## The one architectural decision M2 makes: the ops seam

M1 proved the brain loop pure; M2 needs the brain to *move* mobs. Rule stays:
**`main.ts` is the only KubeJS importer.** Therefore M2 introduces the
**execution seam**:

- `primitives/_types.ts` declares `EntityOps` — the five write operations the
  pack ever performs on entities (`setTarget`, `shootArrow`, `lookAt`,
  `setMotion`, `jump`), keyed by mob uid / player id so `main.ts` can resolve
  cached refs without the pure layers ever seeing an entity.
- `StepCtx` gains `ops: EntityOps` (injected; `NULL_OPS` default keeps every
  M1 test valid). Steps and mob helpers compute **plans** (Vec3s, angles,
  uids) and execute them *only* through `ctx.ops`.
- `BrainCtx` carries `ops` from `tick.ts` deps → `brain/index.ts` →
  `brain/ctx.ts` → `StepCtx`. `main.ts` (pending typings) supplies the real
  implementation; tests use `spyOps()` from the harness.

Consequence: every M2 behavior is unit-testable headless — tests assert the
*ops calls* (what would have happened in-game), never the game.

## Work packages (order & dependencies)

| WP | Module folder | Plan / test docs | Delivers |
|---|---|---|---|
| WP1 | `primitives/` | `primitives.plan.md` / `primitives.test.md` | `_types.ts` (ops port), `arrow.ts` (solver + regression lock), `volley.ts` + `burst.ts` (burst schedule, triple gate), `rotation.ts`, `motion.ts` (incl. fling solver), `aggro.ts` (L1 gate) |
| WP2 | `tick/` + `brain/` | appended sections in `tick.plan.md`, `brain.plan.md` | tech-cd decay in `tick.ts`; `ops` threading through `BrainCtx`/`StepCtx`; harness `spyOps` + `runPhases` ops param |
| WP3 | `mobs/` | `mobs.plan.md` / `mobs.test.md` | `_types.ts` (MobBehavior/MobCtx/Quirk), `zombie.ts` (lane geometry), `skeleton.ts` (range controller + volley helper), `index.ts` registry |
| WP4 | `strat/` | appended section in `strat.plan.md` | `strat/zombie.ts`, `strat/skeleton.ts`, `strat/zombie_skeleton.ts`; registry append (order = tie-break) |

Dependency direction: WP1 → WP2 → WP3 → WP4. **M2 clarification (settled):**
strats may import **pure helpers** from `mobs/*` (no cycle — mobs never import
strats; the "helpers only through the runner" line in `mobs/README.md` applies
to the full design/12 runner era). Mob↔mob and strat↔strat imports stay
forbidden.

## Scope boundaries (what M2 deliberately does NOT do)

- **L5 / creepers** — M3. `fuse.ts` not created; `prime`/`charge` TechKeys
  stay declared-but-unused.
- **Triple volley firing** — the gate + post-dodge solver land and are tested,
  but the strat fires the double **burst**: the tracking-confidence input is an
  adaptation product (design/10, M5). `tripleConfidence(0, …) === false` is the
  wired truth until then — never fires blind (03 law).
- **Volley = burst, not salvo** — arrows release one at a time per draw cycle,
  arrivals one i-frame window apart, beat 2+ knockback-reactive (revised 03 L2
  twice; settled in `OUTLINE.md`). The M2 implementation is a schedule +
  in-flight state, not a same-tick double shot. State addition: `PlayerState.
  knockbackRes` (default 0; read via interop by `main.ts` when it lands).
- **Ballistic constant fit** — `ARROW_CONSTS` ships provisional (0.06/0.99,
  1.21-typical) and is **regression-locked** by the test suite; the VERIFY #4
  telemetry fit swaps constants without touching solver code (that is the
  point of the lock).
- **`movement/` catalog, adaptation, engagement map** — untouched (M4/M5).
- **`main.ts`** — still pending the real typings dump; the ops seam is its
  entire job once available.

## Gate

- **Gate** — [x] `npm run build` ✓ (size rule + typecheck).
  [x] `npm test` ✓ 110/110 — `tests/ballistics.md` cases all green except the
  telemetry fit (deferred with reason: VERIFY #4 fixture owed; constants
  regression-locked meanwhile). [x] Perf gate — measured 2026-12-10: 20-mob
  combat, JFR profile, JS ≈ 1.6ms/tick ≈ 3% of the 50ms budget (≤ ~10%);
  **no companion-mod hatch**. [x] `OUTLINE.md`
  ops-seam + burst decisions logged.