# kubejs/server_scripts/mcagi/primitives/ — Design Summary

The five levers (L1–L5) all "AI" is built from. Each is a typed TS module — a
thin wrapper over KubeJS/Java APIs. Strat and mob modules never touch entity
internals directly; only through these. Bottom of the dependency graph
(imports only `state` + `config`).

| # | Module | Gives us |
|---|--------|----------|
| L1 | `aggro.ts` | `forceTarget(mob, target)` — cross-species targeting via `setTarget`; reaction-latency gate from config |
| L2 | `arrow.ts` | Ballistic solver (`solveBallistics`, pure, vitest-locked) + `shootAt` / `volley` (**burst** — one arrow at a time per draw on different arcs, arrivals one i-frame window apart so damage lands back-to-back; hit-reactive aim through expected knockback; triple gated on `predictWindow` tracking confidence) |
| L3 | `rotation.ts` | `lookAt` wrapper — delta-batched (>2° only), human-error spread ±1.5° at tiers 1–2 |
| L4 | `motion.ts` | `setMotion` (clamped to `maxNudgeSpeed`), `strafeOrbit`, `jump` (on-demand parkour for every mob), `flingCreeper` launcher-side solver |
| L5 | `fuse.ts` | `prime(creeper, ticks)` + `charge` (tier ≥4 gate) |

## Shared contract (law for this folder)

- **Pure of strategy** — primitives move/aim/detonate; they never decide *why*.
  Decisions live in `strat/` and `brain.ts`.
- **Cooldowns live in state** — all gates flow through `MobState.techCd` keyed by
  tech name; no primitive owns its own cooldown logic.
- **Squad ghosting** — squad-affiliated mobs don't push or get pushed by
  teammates; orbit/lane/crossfire math treats allies as collision-free.
  Enforcement: drift-cancel is primary — no native collision-disable exists in
  1.21.1 (18-gap-resolutions); the brain
  drift-cancels teammate-push deltas each tick.
- **Trace logging** — every primitive logs one line when verbose dump mode is on.

## Creeper exemption (inert ammunition is law)

L4 never *walks* a creeper; L5 never self-detonates it. A primed creeper is
100% vanilla-stationary from prime → explode. Any creeper motion comes from
*another mob's* strike + motion-at-impact (`flingCreeper`), reading as vanilla
knockback. Any blast doubles as a vanilla-knockback **boost pad** for allies.

## Choreography contracts

- `lookAt` ≥1 tick before `shootAt` so the draw animation sells the aim;
  skeleton draw sound / creeper hiss stay vanilla (free tells).
- Volley cooldown gates per burst (`40·cooldownMult`), not per arrow; burst
  arrows release one at a time (`volleySpreadTicks`), arrivals one i-frame
  window apart (each lands as damage registers), beat 2+ knockback-reactive.
- A creeper in flight carries `busy = true` until landing/explode so
  choreography doesn't fight physics.

## Purity/testing

Solvers (`solveBallistics`, fling solver) are pure functions — unit-tested in
vitest against M0 flight telemetry (100 logged test arrows fit the only
version-dependent constants in the system).