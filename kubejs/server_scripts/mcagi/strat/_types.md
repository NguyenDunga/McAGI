# _types.ts — Strat types

Shared types for the strat layer. No logic — only the contracts every strat
file implements against.

## StratDef

```ts
interface StratDef {
  key: string;                     // registry / kill-switch key
  required: Role[];                // ordered role list; a missing required
                                   // member → strat is not a candidate
  baseWeight: number;              // scoring input (M5 telemetry decays it)
  steps: StepDef[];                // ordered set-play steps
  flags: keyof Config['strats'];   // per-strat kill switch
}
```

## StepDef

Each step: `run(squad) → boolean` (true = completion condition met → advance),
`done()`, `isBroken(squad)` (→ break → regroup), and an implicit timeout
(`60 × cooldownMult` ticks → counts as break; strats must never deadlock).

Step functions are plain TS calling primitives (L1–L5) and mob behavior
helpers; they never touch entity internals directly and never rescan terrain
(read the squad's cached `TerrainBonus` instead).