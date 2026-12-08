# aggro.ts — L1: Forced targeting

`forceTarget(mob, target)` — the foundational lever. Wraps
`Monster.setTarget` via ProbeJS typings / Java interop so any mob can be forced
to attack any entity, cross-species (zombie chases creeper; skeleton-strikes-
creeper; teammate launches all depend on this).

## Behavior

- **Reaction-latency gate** — strats call through a wrapper that skips the call
  unless the squad's reaction gate elapsed (`config.reactionTicks`; tier 1 =
  sluggish notices, tier 5 = instant).
- **No side effects** on vanilla hurt memory — no hurt flash, no knockback, no
  thorns interaction (the old `damage 0` hack's problems don't exist here).
- **Vanilla overrides** — if the mob re-targets on its own (player punched it),
  the next L1 pass simply re-injects; the plan wins within reaction latency.

Pure of strategy: forces a target, never decides why.