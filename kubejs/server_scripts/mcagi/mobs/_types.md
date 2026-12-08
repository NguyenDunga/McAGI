# _types.ts — Mob behavior types

Shared types for the mob layer. No logic — the contract every mob module
implements against, plus the typed context wrapper strats receive.

## MobBehavior

```ts
interface MobBehavior {
  type: string;                          // 'minecraft:zombie' etc.
  roles: Role[];                         // preference order when claiming slots
  onLock(m: MobCtx): void;               // once when squad commits & role assigned
  onStep(m: MobCtx, step: StepDef): void; // per brain-phase choreography
  quirks?: Quirk[];                      // passive reactions (peel, intercept)
}
```

## MobCtx

Typed wrapper over the mob's scores/tags/position — the only surface strat step
scripts and the brain may touch a mob through (entity internals stay behind
primitives and this wrapper).

## Variant profiles

Variants (`IsBaby` flag) are separate profiles *inside* the same mob file —
they share the file's helpers and follow the one-file-per-mob rule.