# index.ts — STRATS registry

The single registry of all 32 v1 strats. `brain.ts` imports this to enumerate
candidates at scoring time; nothing else indexes strats.

## Responsibilities

- Collect every `strat/<key>.ts` `StratDef` into one exported registry.
- **Registry order is the deterministic tie-break** for equal scores (highest
  index wins — stable and debuggable).
- Expose kill-switch lookup by `flags` key against `config.strats`.

## Adding a strat later

1. New file `strat/<key>.ts` implementing `StratDef`.
2. One line in this registry.
3. Optional config flag + terrain-bonus hooks.

No brain/tick/state changes required — that independence is the point of the
registry design.