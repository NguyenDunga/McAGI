# state.plan.md — `state.ts` + `strat/_types.ts` (WP1)

**Specs:** `design/11` (canon), `kubejs/.../mcagi/state.md`, `strat/_types.md`.
**Depends on:** nothing (bottom data layer). **Blocks:** everything.

## `state.ts`

Types declared here per 11 §Placement:

- `Uuid`, `Vec3 {x,y,z}` (plain objects — never Java classes),
  `Role = 'shield'|'range'|'demo'|'flank'|'utility'`,
  `TechKey` = the 15-key const list from 11, `SquadPhase =
'scoring'|'executing'|'regroup'`.
- `MobState`: uid, cached `entity` ref (opaque in M1), `variant` (set at join,
  never mutated — `isBaby` read lives here), `squadId` (-1 unaffiliated),
  `role`, `techCd: Map<TechKey, number>`, `busy` + `busySinceTick`,
  `lastSeenTarget` LOS flag, `assignee` (inert M1).
- `SquadState`: id, leader, members[], target (focus), phase, stratKey,
  stepIndex, stepTick, rescoreCd, lastScore, cached `TerrainBonus`,
  `group: Uuid[]` + `assignments` (inert M1 — 19).
- `PlayerState`: uid, pos/prevPos/velocity, `group: -1` (inert), heldItem.
- `TerrainBonus`: lavaNear, ledgeNear, coverInLane, openSky, enclosed, crowd
  — all zero in M1.

Exports: `mobs`/`squads`/`players` maps, `telemetryLog`
(`{strat, score, outcome, durationTicks}`), `tickCount`, `reset()`,
`phaseOf(uid)`, `zeroTerrain()`, and the shared cooldown contract
`isTechReady(mob, key)` / `consumeTech(mob, key, mult)` (`base × mult`).

Imports **nothing** from brain/strat/mob layers.

## `strat/_types.ts`

`StratDef`, `StepDef`, `StepCtx` exactly per `design/11`. M1 subset: ctx
carries `squad/stepIndex/tick/member()/members()/target/terrain`; engagement
accessors (`group`, `assigneeFor`) declared, inert (`// M1: inert, 19`).

## Acceptance

- [ ] `npm run typecheck` clean. [ ] ≤120 lines/file, ≤60 lines/function.
- [ ] No imports from layers above. [ ] `reset()` = fresh-boot state.
