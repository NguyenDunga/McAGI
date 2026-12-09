# config.plan.md — `config.ts` (WP2)

**Spec:** `kubejs/.../mcagi/config.md` (+ `design/02`). Pure data + validated
setters, no behavior. **Depends on:** nothing.

## `config.ts`

`Config` interface with defaults: `enabled`, `tier 1–5`, `squadCap 6`,
`cohesionRadius 20`, `groupRadius 20` + `splitMinSquad 4` (inert M1),
`reactionTicks` (12→1 across tiers), `cooldownMult` (1.6→0.4),
`rescoreInterval 20` (tier 5 = 10), `rescanInterval 40`, `maxNudgeSpeed 0.15`,
`predictWindow 40`, `strats: Record<string, boolean>`.

`TIER_PRESETS: Record<1|2|3|4|5, Partial<Config>>` — pure knob presets; no
fairness/mercy knobs exist. Tier ≥4 flags charged creepers.

Exports: `current`, `applyTier(t)`, `set(key, value)` (typed + validated:
number ranges, tier ∈ 1..5, bool), `setStrat(key, on)`,
`isStratEnabled(key)` — **unknown key ⇒ enabled** (kill switches only ever
subtract), `resetConfig()`.

Validation policy: unknown key / out-of-range ⇒ return `false`, config
untouched, no throw (`/mcagi` reports back).

## Acceptance

- [ ] Defaults match `config.md` exactly.
- [ ] `applyTier` merges Partial over current — absent knobs unchanged.
- [ ] ≤120 lines/file, ≤60 lines/function.
