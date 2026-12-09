# kubejs/server_scripts/mcagi/mobs/ — Design Summary

One self-contained file per vanilla mob. Each module owns choreography helpers
the strat scripts call, plus per-mob reaction quirks. Mobs never import each
other. Full per-mob spec: `design/06-mob-files.md`.

## Files

| File | Owns |
|---|---|
| `_types.ts` | `MobBehavior` interface + `MobCtx` typed wrapper |
| `index.ts` | `behaviors` registry (brain resolves by entity type + variant key at lock time) |
| `zombie.ts`, `skeleton.ts`, `creeper.ts`, `spider.ts`, `enderman.ts` | One per mob |

## Shared shape

```ts
interface MobBehavior {
  type: string;                    // 'minecraft:zombie' etc.
  roles: Role[];                   // preference order when claiming slots
  onLock(m: MobCtx): void;         // once per squad commit / role assignment
  onStep(m: MobCtx, step: StepDef): void;  // per brain-phase choreography
  quirks?: Quirk[];                // passive reactions (peel, intercept)
}
```

## Shared capabilities (all mobs, via L4)

- `jumpOnDemand()` — vertical impulse for parkour (vault obstacles, stair-hop,
  chase climbers); choreography jumps over terrain instead of pathing around it.
- **Ghosting** — squad mobs don't push/get pushed by teammates; lane/orbit/
  crossfire geometry is computed collision-free.

## Per-mob highlights

- **zombie** (shield): `laneBlock` body-block slide, `interceptArrow` quirk,
  `launch` (melee strike flings a primed creeper via motion-at-impact), blast-
  boost timing.
- **skeleton** (range/anchor): `keepRange`, `takeHeight`, `crossfire` volley
  sync, `doubleVolley` / `tripleVolley` (burst fire — one arrow per draw,
  i-frame-spaced arrivals; tracking-window gated), `arrowLaunch`.
- **creeper** (demo): **zero movement API** — inert ammunition, stationary
  prime → explode. `prime`/`charge` only; `hesitation` quirk at tiers ≤2.
- **spider** (flank/wrapper): `gazeLurk` is a no-op by design (never fight the
  vanilla freeze), `orbitSlot` wrap geometry, `wallClimb` validation.
- **enderman** (utility/builder): `boxPlan` / `routePlan` step lists per
  `design/07-enderman-boxing.md`; suspends placement when observed (crosshair
  dot > 0.95 within 16).

## Variants (same entity, own profile)

A variant = same entity with a distinguishing flag (`IsBaby`); lives *inside*
the mob's file as a separate profile — one-file-per-mob holds. The brain reads
the flag at join and never mutates it; the pack never spawns or converts —
profiles activate only on naturally occurring babies (drowned conversion,
jockey spawns, spawners).

**`zombie.ts` baby profile — Raider:** `harass` dart-in/screen behavior,
`decoy` jittery-orbit quirk (ghosting weaves it through ally slots), `ride`
vanilla spider-jockey mount (pending VERIFY #7). Roles: `['flank','shield','any']`.