# brain.plan.md — squad brain (WP4) — the bulk of M1

**Specs:** `kubejs/.../mcagi/brain.md`, `design/04`, `design/14` (fail-open),
`tests/commit-loop.md`. **Depends on:** WP1–WP3. **Blocks:** tick.

## File split (size rule ≤120/file forces it — settle now)

```
mcagi/brain/
  index.ts    — surface for tick/main: runBrainPass(phase), rescan()
  detect.ts   — detection, ids, caps, invariant self-heal
  roles.ts    — role binding by preference + required/optional filtering
  scoring.ts  — baseWeight + full terrain formula over cached TerrainBonus
  loop.ts     — state machine: advance/timeout/break/regroup/dissolve
```

No `brain.ts` file (update `mcagi/README.md` module map when landed).
All pure — signatures take `(state, cfg, clock)`-shaped inputs; zero KubeJS
imports in the folder (grep-check at review).

## detect.ts — every `rescanInterval`

Unaffiliated hostiles in **uid order**: join nearest squad with leader ≤
`cohesionRadius` under `squadCap` → else found new squad within 24 of a player
→ else stays unaffiliated (vanilla). Self-heal (14) before scanning: drop
dead/left mobs, dissolve empty, re-elect leader (lowest uid), fix
double-affiliation; unrepairable ⇒ dissolve. No recruiting — composition only
shrinks. HARD_CAP = `squadCap` in M1 (no second cap; 19 deferred).

## roles.ts — binding

Preference: zombie→shield · skeleton→range · creeper→demo · spider→flank ·
enderman→utility; ties nearest-first (uid order stands in for tests); `'any'`
claims last. Missing required ⇒ not a candidate (registry pre-filters);
missing optional ⇒ `member()` null, sub-beat skipped.

## scoring.ts — M1-minimal

Full 04 terrain formula implemented, fed the cached zero `TerrainBonus` in M1
(real scan is M2+). Tie-break: highest registry index. No PlayerBonus (10),
no group terms (19).

## loop.ts — state machine (per brain phase, leader in-phase)

- `scoring`: rescoreCd 0 → score candidates → commit argmax → `executing`,
  stepIndex 0, `onEnter` once.
- `executing`: `isBroken` **before** `run`; `run()===true` → `onExit` +
  advance + `onEnter` (last step done ⇒ regroup); timeout
  `60 × cooldownMult × timeoutMult` ⇒ break.
- Fail-open (14): step calls in try/catch — throw ⇒ break, `onExit` still
  runs, log once per rate-limit window. Stale `busy` 200t TTL (L1 side, tick).
- `break` → `regroup`: clear strat/step, `rescoreCd = rescoreInterval`.
- Dissolve: squad empty / all-LOS-false / target gone. Leader death with
  members alive ⇒ lowest-uid survivor + regroup. `enabled=false`: sweep —
  dissolve all, clear busy, no-op afterwards.

## Acceptance

- [ ] Size rule green (`npm run build` proves). [ ] Zero KubeJS imports.
- [ ] 02 invariants enforced at rescan. [ ] No deadlock: timeout or exit on
      every phase.

---

# M2 section — the ops seam (WP2)

`BrainCtx` gained `ops?: EntityOps` (default `NULL_OPS`); `runBrainPass` /
`tickOneSquad` take an optional ops argument threaded to `StepCtx.ops` —
`main.ts` will inject the real implementation (pending typings). Pure layers
never see entities. `makeCtx` fills `ctx.ops`. No other loop semantics
changed; M1 suite passes unmodified except M2-key isolation (`setStrat` off
in `beforeEach` — real strats out-weight probe strats by design).
