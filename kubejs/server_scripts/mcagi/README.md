# kubejs/server_scripts/mcagi/ — Design Summary

The brain proper. **Each module is a self-contained folder** holding its code,
its test suite (`*.test.ts`), and its plan pair (`*.plan.md` / `*.test.md`)
beside the spec `.md` — see `CONVENTIONS.md` (repo root).

## Module map

| Folder        | Owns                                                                                             | Spec |
| ------------- | ------------------------------------------------------------------------------------------------ | ---- |
| `main/`       | Event wiring: ServerTickEvent, entity join/leave/death, player join/quit, `/mcagi` chat commands (parsing wiring in `chat.ts`) | 01   |
| `state/`      | ⭐ Single source of truth — all mutable state declared exactly once, here                        | 02   |
| `config/`     | Knobs + tier presets 1–5 + per-strat kill switches                                               | 02   |
| `tick/`       | Phase-stagger scheduler (`phase = uid % 4`)                                                      | 01   |
| `brain/`      | Squad detection → role assignment → scoring → commit loop                                        | 04   |
| `strat/`      | Strategy registry + one file per composition key                                                 | 05   |
| `mobs/`       | Per-mob behavior modules                                                                         | 06   |
| `movement/`   | Movement catalog: locomotion, orbit, parkour, climb, path policies, guards                       | 09   |
| `adaptation/` | Observe → decaying tags → PlayerBonus → reactive quirks                                          | 10   |
| `primitives/` | L1–L5 typed lever modules                                                                        | 03   |
| `devops/`     | ⭐ In-game operator console: `/mcagi` help/spawn/prep/clear/scenarios/run/verify/errors (pure)  | 20   |

Shared test fixtures live in `tests/harness.ts` (repo root) — every suite
imports them; no suite grows bespoke fixtures.

## State model (`state.ts`)

Runtime-only plain TS objects; a server restart clears everything — deliberate.
Three maps: `mobs: Map<Uuid, MobState>`, `squads: Map<number, SquadState>`,
`players: Map<Uuid, PlayerState>` (position history → velocity for prediction).

`MobState`: uid (phase = uid % 4), cached entity ref, variant key (set at join,
never mutated — e.g. `IsBaby`), squad id (-1 = unaffiliated), role, per-tech
cooldown map, `busy` lock, LOS flag.
`SquadState`: leader, members, target, state machine
(`scoring | executing | regroup`), committed strat key, step index/timer,
rescore cooldown, cached `TerrainBonus`.

Invariants (brain enforces, tests assert): members ⊆ live mobs; exactly one
leader per squad (death → lowest-uid survivor); mob in ≤1 squad; committed strat
⇒ executing with all required members alive.

## Scheduler & stagger

- **L1 pass** — every tick, all mobs of executing squads (reaction-latency gated).
- **Brain pass** — every 4t per phase group; runs the squad state machine for
  squads whose leader is in the phase.
- **Rescore clock** — per-squad, only heavy work (terrain scans, scoring) happens
  here, never in the per-tick path.

Entity refs are cached at join; never re-lookup entities by id in hot paths
(JS↔Java boundary is the main perf cost — batch everything).

## Squad brain (`brain.ts`)

Loop: SCORING → commit argmax → EXECUTING (step-by-step with timeout = break)
→ BREAK/regroup → rescore → next-best. Squad only shrinks; no recruiting.
Scoring = static baseWeight + terrain/sync/spectacle bonuses − whiff risk;
deterministic tie-break by registry index. M5 telemetry decays weights of
strats producing boring deaths.

## Config & commands (`config.ts`)

Knobs: `enabled`, `tier`, `squadCap` (6), `cohesionRadius` (20),
`reactionTicks`, `cooldownMult`, `rescoreInterval`, `rescanInterval`,
`maxNudgeSpeed`, `predictWindow`, per-strat kill switches. Tier presets are
pure knob presets — no fairness knobs exist. `/mcagi tier|config|strat|dump|reload`
is the config UX; the operator-console subs (`help`/`spawn`/`prep`/`clear`/
`scenarios`/`run`/`verify`/`errors`) live in `devops/` (design/20).

## Performance budget

Batch and cache; ≤0.1ms L1 pass @40 mobs, ≤0.3ms brain pass per phase @10
squads, rescan selector-only, rescore on cached terrain. Full spec: `design/08`.
