# tick.plan.md — `tick.ts` phase-stagger scheduler (WP5)

**Spec:** `kubejs/.../mcagi/tick.md`, `design/01` §Scheduler. Pure — `main.ts`
feeds it. **Depends on:** WP1, WP4.

## `tick.ts`

```ts
runTick(tick: number, deps: TickDeps): void
// deps: { cfg, brainPass(phase), rescan(), onRescoreDue(squad) }
```

Per ServerTickEvent(post), in order:

1. **L1 pass — every tick, all mobs** of executing squads whose reaction gate
   allows (`tick − lastL1Tick ≥ cfg.reactionTicks`). M1 body: stale-`busy`
   200t TTL sweep (14) + LOS-flag refresh hook (no-op in M1).
2. **Brain pass — phase group:** squads whose **leader** `uid % 4` equals
   `tick % 4` → `brainPass`.
3. **Rescan clock:** every `cfg.rescanInterval` ticks → `rescan()` (shared,
   selector-only).
4. **Rescore clock:** `rescoreCd` decremented in the leader's phase; zero ⇒
   SCORING on the leader's next brain phase — heavy work never in the
   per-tick path.

Budgets (08) locked by shape: no per-tick entity iteration outside the single
`state.mobs` pass; L1 ≤0.1ms @40 mobs, brain pass ≤0.3ms/phase @10 squads.

## Acceptance

- [ ] Mob work spread 1/4 per tick by phase — provable in tests.
- [ ] No phase runs another phase's squads (leader-phase rule).
- [ ] ≤120 lines/file, ≤60 lines/function.

---

# M2 section — tech-cd decay (WP2)

`sweepStaleBusy` now also decrements every `MobState.techCd` value by 1 per
`runTick` (never negative), in the same fail-open sweep — cooldowns are state
(design/11 shared contract); no primitive owns cooldown math. Cases added to
`tick.test.md`. `TickDeps` shape unchanged.
