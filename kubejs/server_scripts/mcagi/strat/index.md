# index.ts — STRATS registry

The single registry of all strats (catalog v1.2 = 40 keys + dummy). `brain`
imports this to enumerate candidates at scoring time; nothing else indexes
strats. **M4.5 size-rule split:** the append-only array lives in
`strat/catalog.ts`; `index.ts` owns the query surface (`byKey`, `isEnabled`,
`candidates`) and re-exports `STRATS`.

## Responsibilities

- Collect every `strat/<key>.ts` `StratDef` into one exported registry
  (array in `catalog.ts`).
- **Registry order is the deterministic tie-break** for equal scores (highest
  index wins — stable and debuggable).
- Expose kill-switch lookup by `flags` key against `config.strats`.
- Filter candidates by composition (`composition.ts`) + roles + kill switch.

## Adding a strat later

1. New file `strat/<key>.ts` implementing `StratDef` (+ same-named `.md`).
2. One line in `catalog.ts` — APPEND-ONLY, never reorder.
3. Optional config flag + terrain-bonus hooks.

No brain/tick/state changes required — that independence is the point of the
registry design.