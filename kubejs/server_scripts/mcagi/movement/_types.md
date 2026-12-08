# _types.ts — Movement types

Shared types for the movement catalog. No logic — contracts only.

## PathPolicy

```ts
type PathPolicy = 'vanilla' | 'steered' | 'manual';
```

Declared per strat step (with per-mob free-form defaults, 09 policy table).
`pathpolicy.ts` enforces; callers never set goal selectors themselves.

## MovementIntent

What callers pass down: target point/center, mode params (radius, omega,
tolerance, arc), policy, burst allowance. Carries no game refs — pure data so
controllers are unit-testable against mock worlds.

## Probe & geometry types

- `ProbeResult` — `blockAt` spot-probe outcome (air/solid/fluid/hazard).
- `StepMap` — local cached step map for `takeHeight`/parkour (≤40 probes per
  full scan, cached per strat step run; never rescanned mid-step).
- `ClampTier` — `cosmetic` (0.15) / `burst` (2×) / `tech` (fling 1.2, L4-owned).

Mob-state coupling (`MobState.entity`, `techCd`) is bound in `core.ts`, not here.