# config.ts

All knobs, tier presets, and per-strat kill switches. Pure data + validated
setters — no behavior lives here.

## Config interface

`enabled`, `tier` (1–5), `squadCap` (default 6), `cohesionRadius` (default 20),
`groupRadius` (default 20 — engagement clustering, 19), `splitMinSquad`
(default 4 — smallest squad that spreads pins, 19),
`reactionTicks` (L1 latency floor: 12 → 1 across tiers), `cooldownMult`
(1.6 → 0.4), `rescoreInterval` (20; tier 5 = 10), `rescanInterval` (40),
`maxNudgeSpeed` (0.15 b/t), `predictWindow` (40t tracking for triple volley),
`strats: Record<string, boolean>` kill switches keyed by strat registry key.

Adaptation knobs (`design/10-adaptation.md`): `rangedDecay` 200 · `meleeDecay`
120 · `shieldDecay` 60 · `builderDecay` 160 · `pearlDecay` 100 · `gappleDecay`
300 · `peekWindow` 20 · `reactiveRescoreCd` 20 — all tier-presettable.

## Tier presets

`TIER_PRESETS: Record<1|2|3|4|5, Partial<Config>>` — pure knob presets merged
over the current config by `/mcagi tier`. No fairness knobs exist (no caps, no
mercy rules, by design). Tier ≥4 flags charged creepers.

## Command surface (backing store for `/mcagi`)

`tier`, `config <key> <value>` (typed, validated), `strat <key> <on|off>`,
`dump` (pretty-print config + live squad states), `reload` (no-op parity).
