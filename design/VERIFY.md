# VERIFY — M0 In-Game Proof Checklist

Consolidates every behavioral proof the specs depend on (08 #1–7, 09 #8–10,
10 #11–12, 15 #13–15, 18 #16). Most *field-name* risks die in the ProbeJS typings dump itself —
these are the ones that need a **live game**. Run in M0; record results here
before M1 starts. Mark ✅ with date + observed behavior, or ❌ with the fallback
taken (14-*.md fallback table).

| # | Claim to prove | Procedure | Pass criterion | Status |
|---|---|---|---|---|
| 1 | Pinned stack boots (17 §7 decision) | NeoForge · MC 1.21.1 · KubeJS 2101.7.x · ProbeJS 8.0.3 in `dev-instance/`; boot server | server boots, `/probejs` dump succeeds; note any API gaps | ⬜ |
| 2 | `setTarget` forces cross-species chase (L1 foundation) | throwaway script: spawn zombie, `setTarget` a creeper | zombie chases/attacks the creeper; re-inject survives vanilla re-target on punch | ⬜ |
| 3 | Creeper swell API (L5 — 18 §2) | **3a** `setSwellDir(1)` → hiss/flash/swell, `setSwellDir(0)` defuse, vanilla fuse expiry + `ExplosionKubeEvent`; **3b** reflection fuse-length write (`maxSwell`/`swell`); **3c** charge via `DATA_IS_POWERED` + `EntityData.set` | 3a alone suffices for M1–M3; 3b/3c pass/fail recorded in `DUMPED-AGAINST.md` with graceful-fallback check | ⬜ |
| 4 | Arrow telemetry → L2 solver constants | fire 100 logged test arrows across ranges/heights; record per-tick positions | positions fit `solveBallistics` constants within 1 block @ 20t; JSON saved as `tests/fixtures/arrow-flight.json` | ⬜ |
| 5 | Enderman pickable whitelist | confirm against current game code (not wiki); hardcode in `config.ts` | whitelist constant reviewed; spot-check 5 blocks in-game (place/steal) | ⬜ |
| 6 | Teammate collision (ghosting) + jump-as-parkour | (a) find interop to disable entity push, or measure drift; (b) `jump` velocity write on a vanilla zombie | (a) disable works OR drift measurable & cancelable; (b) jump reads as a clean 1-block vault — record takeoff window empirically | ⬜ |
| 7 | Baby zombie flag + jockey mount | read `IsBaby` at join from typings; try `startRiding` interop (baby→spider) | flag readable; mount works and renders/behaves as vanilla jockey — else jockey degrades to solo harass (06) | ⬜ |
| 8 | Write order (STEERED/fallback viability) | post-tick `setDeltaMovement` in ServerTickEvent post; watch a MANUAL-steer zombie | our write is what physics integrates that tick; goal selectors don't recompute after it | ⬜ |
| 9 | Goal surgery (MANUAL viability) | interop handle on `goalSelector`; disable MoveTo on a spawned zombie | mob still attacks/turns, catalog fully owns translation | ⬜ |
| 10 | Water behavior | creeper & spider path through water channels; submerge tests | document swim/drown semantics; decides water-swim shortcut row of the feasibility matrix (09) | ⬜ |
| 11 | Adaptation event names | confirm in typings: projectile spawn, block place/break, shield use, item consumption | all four hook names resolved — no guessing in `adaptation/observe.ts` | ⬜ |
| 12 | Held-item read cost | sample held item once/tick for all nearby players inside the players pass | inside the players-pass budget (08); no measurable tick delta @ 4 players | ⬜ |
| 16 | Reflection reachability (18 §1) | one script exercising all three bounded tiers: `maxSwell`/`swell` write, `DATA_IS_POWERED` read+set, `goalSelector` protected-field read | all three succeed, or each degrades to its named fallback (18 §1 table); results recorded in `DUMPED-AGAINST.md` | ⬜ |
| 13 | Enderman block pickup (15 §4) | interop read/write of the held block (`carriedBlockState` equivalent); make an enderman pick up a whitelist block; look at it mid-carry | pickup + carry observable via interop; vanilla pickup sound plays; deterrence drops the block on sight — else reclamation degrades to placement-only | ⬜ |
| 14 | Explosion carve vs structures (15 §1–2) | detonate creepers against wood/dirt/sand faces and stone-brick faces; charged vs normal at tier ≥4 | carve radius/shape predictable enough for the mouth-cell probe; stone-tier survives default power; charged delta recorded for `breachable` list | ⬜ |
| 15 | Plunging-fire trajectories (15 §7) | fire high-arc volleys at a target behind a wall top / under a roof edge | apex clears the occluder, descent ray lands on target; no arrows stuck in wall geometry — solver's apex-clear rule confirmed | ⬜ |

## Static-audit notes (17-library-audit.md — read before running this list)

- **#1** — conditionally answered: KubeJS exists for modern MC but is
  **NeoForge-only above 1.20.1**; ProbeJS stops at 1.21.1. The platform
  decision (17 §7) must land before #1 can be closed.
- **#3** — **elevated to top risk**: no KJS surface and no access-transformer
  entry for the creeper fuse. The M0 proof must also *choose* the detonation
  path: fuse-field reflection vs companion-mod AT vs `level.explode()`
  fallback (17 §3/§6).
- **#8** — structurally settled: `ServerEvents.TICK` fires at `tickServer`
  RETURN (post-tick) by construction. In-game confirmation remains.
- **#9** — expected outcome: goal surgery unavailable (private flags, no AT) →
  post-write override is the primary MANUAL mechanism.
- **#6** — no collision-disable API exists at all → drift-cancel is primary.
- **18 §4** — #2/#13 demoted (visibility proven at bytecode level: `setTarget`,
  `getCarriedBlock`/`setCarriedBlock`, `isBaby`/`setBaby` all public); #6 first
  half closed; #3 restructured onto the swell API; #16 added (reflection tiers).

## After M0

- `typings/DUMPED-AGAINST.md` records the KubeJS/game versions (01 dev workflow).
- Every ❌ has its fallback **implemented and recorded** before M1 — a fallback
  discovered later is a re-spec, and re-specs are OUTLINE decision lines.
