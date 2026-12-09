# strat.plan.md — `strat/index.ts` + `strat/dummy.ts` (WP3)

**Specs:** `kubejs/.../strat/index.md`, `strat/_types.md`, `design/05`
(registry semantics). **Depends on:** WP1. **Blocks:** brain.

## `strat/dummy.ts` — the commit-loop exercise strat

```
key: 'dummy'   required: ['shield']   baseWeight: 10   flags: 'dummy'
steps:
  approach — run(): stepTick ≥ 40 → true (tests advance)
             isBroken(): target dist > 64 (tests break)
  hold     — run(): false; timeoutMult: 2 (tests timeout: 60×cooldownMult×2)
```

No entity mutation — steps read only `ctx` counters + `ctx.target` position
(pure math). No possible deadlock: advance or timeout always fires.

## `strat/index.ts` — registry

- `STRATS: StratDef[]` — append-only; **array index = tie-break (highest
  wins)**, never reorder. M1 contents: `[dummy]` (catalog grows here in M2+).
- `byKey(key)`; `candidates(members, cfg)` — filter by kill switch
  (`cfg.isStratEnabled(flags)`) + every `required` role claimable from the
  member role multiset; returns registry order.
- `isEnabled(strat, cfg)` re-export for brain.

## Acceptance

- [ ] Append-only order documented in header comment.
- [ ] `candidates` stable order; empty members ⇒ empty, no throw.
- [ ] ≤120 lines/file, ≤60 lines/function.
