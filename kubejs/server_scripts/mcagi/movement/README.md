# kubejs/server_scripts/mcagi/movement/ — Design Summary

The movement catalog: **the caller layer for the mob base.** Every strat step
and mob helper that moves a mob declares intent here; nothing below this folder
writes velocity except through it. Full design: `design/09-movement.md`
(catalog, path policies, guards).

## Layering

```
strat steps + mob helpers          ← declare intent ("hold r=2 slot 3")
movement/  (this folder)           ← catalog: solvers, controllers, policies
primitives/motion.ts               ← raw L4 writes (setMotion/jump/fling)
KubeJS entity API + vanilla physics
```

Dependencies: `movement/* → primitives/motion.ts, state, config`. Never the
reverse — primitives stay pure of strategy; movement stays pure of choreography
intent beyond the call signature.

## Files

| File | Owns |
|---|---|
| `_types.ts` | `PathPolicy`, `MovementIntent`, probe/step-map types |
| `core.ts` | raw-write wrappers: clamped `setMotion`, `jump`, drag/gravity compensation, write timing, trace |
| `locomotion.ts` | `chargeAt` (arc), `retreat`, `backpedal`, `laneSlide`, `dartIn/dartOut` |
| `orbit.ts` | `strafeOrbit`, `holdSlot`, `keepRange`, `takeHeight` |
| `parkour.ts` | probes + `vault`, `stairHop`, `scramble`, `dropControl`, `squeezeCheck`, `blastBoost`, `stuckBreak` |
| `climb.ts` | spider-only `wallClimb` validation (vanilla climb, freeze-aware) |
| `pathpolicy.ts` | VANILLA/STEERED/MANUAL policies, goal-selector surgery, post-write override, restore |
| `guards.ts` | terrain suicide probes (VANILLA/STEERED), hazard-herding exemption |

## Laws (inherit from 03/09 — never violate here)

- Velocity is law: no teleports, no position writes, ever.
- Cosmetic motion ≤ `config.maxNudgeSpeed`; burst ≤2× cap; fling ≤1.2 (L4).
- Creepers: catalog never moves one — flight is launcher `flingCreeper` only.
- One velocity write per mob per tick (brain-phase post-tick), then physics.
- Ghosting: all geometry math treats allies as collision-free; drift-cancel in
  `core.ts` subtracts teammate-push deltas.