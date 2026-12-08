# index.ts — Behavior registry

The single registry of mob behavior modules. The brain resolves a mob's
behavior by entity type **and variant key** at lock time (`MobState.variant`,
set at join from the `IsBaby` flag or equivalent) — e.g. a baby zombie resolves
to `zombie.ts`'s baby (raider) profile.

```ts
export const behaviors: MobBehavior[] = [zombie, skeleton, creeper, spider, enderman];
```

No dynamic dispatch tables beyond this list. Mobs never import each other;
strats reach mob helpers only through the runner.