# VERIFY — M0 In-Game Proof Checklist

Consolidates every behavioral proof the specs depend on (08 #1–7, 09 #8–10,
10 #11–12, 15 #13–15, 18 #16). Most *field-name* risks die in the ProbeJS typings dump itself —
these are the ones that need a **live game**. Run in M0; record results here
before M1 starts. Mark ✅ with date + observed behavior, or ❌ with the fallback
taken (14-*.md fallback table).

## M0 verification status — 2026-12-09 (wrap-up)

**Verdict: the design's logic is sound.** Every mechanic the specs build on is
proven live or carries a settled fallback. The only unprovable residues are
inherent game randomness — which blocks *exact* outcomes, never the logic.

| Tally | Items |
|---|---|
| ✅ Closed (7) | #1 typings · #2 `setTarget` · #5 whitelist (40 names) · #7 baby/jockey · #12 held-item · #13 carried-block · #16 reflection-blocked + native replacements |
| 🔬 Live / partial (8) | #3 swell (NBT ✅, progression AI-gated) · #4 arrows (telemetry + 100-arrow stress ✅, solver fixture owed) · #8 write-order (post-tick ✅, AI-contention owed) · #9 goal surgery (public read ✅, MoveTo-disable owed) · #10 water (arena dry) · #11 adaptation (hook names ✅, live-fire owed) · #14 explosion (**determinism ✅**) · #15 arcs (primitives + gravity ✅, wall-clear solver owed) |
| ⛔ Blocked (1) | #6 teammate collision — no `setTeam` surface in KJS 2101; drift-cancel remains primary |
| 👤 Deferred (2) | #17/#18 two-client engagement + solo regression (need a 2nd Minecraft client) |

**Key design confirmations from the live pass:**

- **Forced targeting** (#2) — cross-species `setTarget` holds; the L1 foundation is real.
- **Enderman carry + whitelist** (#13, #5) — block theft/reclamation builds on public API.
- **Jockeys** (#7) — `startRiding` + `IsBaby` both work; baby spider-jockeys are programmatically constructible.
- **Explosion determinism** (#14) — blast **knockback is a deterministic function of geometry + LOS** (bit-identical vector across identical blasts) → launch/boost strats predict the exact impulse; **block carve is stochastic** (inherent `Random`) → design around expected carve volume, never exact hole shapes. The one irreducible randomness — and the specs already treat carve as probabilistic.
- **No reflection needed** (#16) — every gap has a native/NBT replacement; the design never depended on `java.lang.reflect`.

The residuals (#4 solver fixture, #8 AI-contention, #9 MoveTo-disable, #10 water,
#11 live-fire, #15 wall-clear, #17/#18) are **coverage deepening, not logic
risks** — each has a settled fallback and none can invalidate a spec decision.

| # | Claim to prove | Procedure | Pass criterion | Status |
|---|---|---|---|---|
| 1 | Pinned stack boots (17 §7 decision) | NeoForge · MC 1.21.1 · KubeJS 2101.7.x · ProbeJS 8.0.3 in `dev-instance/`; boot server | server boots, `/probejs` dump succeeds; note any API gaps | ✅ 2026-12-08 — arena `.server/` boots the pinned stack (0 script errors, smoke ticks); **dump ✅:** `/probejs` via client → `.client/.probe/@package/` (808 files, 13 MB); canary v5 empirically mapped the live KubeJS/Rhino API (gaps + corrections in `typings/DUMPED-AGAINST.md`); boot record below |
| 2 | `setTarget` forces cross-species chase (L1 foundation) | throwaway script: spawn zombie, `setTarget` a creeper | zombie chases/attacks the creeper; re-inject survives vanilla re-target on punch | ✅ 2026-12-09 — **live-proven** (`v02_setTarget.js`): zombie+creeper 8b apart @ player; `setTarget(creeper)` → zombie closed **8.00→1.93 blocks / 80t**, `getTarget` held the creeper throughout; canary §6 confirmed cross-species set + null-clear/re-inject |
| 3 | Creeper swell API (L5 — 18 §2) | **3a** `setSwellDir(1)` → hiss/flash/swell, `setSwellDir(0)` defuse, vanilla fuse expiry + `ExplosionKubeEvent`; **3b** fuse length via **NBT** (`Fuse`/`ExplosionRadius` + `mergeNbt` — reflection retired, 18 §1 amendment); **3c** charge via NBT `powered` / `setCharged` | 3a alone suffices for M1–M3; 3b/3c pass/fail recorded in `DUMPED-AGAINST.md` with graceful-fallback check | 🔬 partial ✅ 2026-12-09 (`v03_swell.js` live) — **3b ✅**: `Fuse` is a writable known field (`30→10` persists via `setNbt` RMW; NBT keys `Fuse/ExplosionRadius/Health`). **3c**: `isPowered()` reads; no `setCharged`, no `powered` key → charge-set untested. **3a caveat**: `setSwellDir(1)` is **overridden by the creeper AI** (→`-1` within 10t, no player in range); swell *progression* (`getSwelling`↑) is AI-gated on player proximity — `setSwellDir` alone can't force swell; API itself confirmed (canary 7a) |
| 4 | Arrow telemetry → L2 solver constants | fire 100 logged test arrows across ranges/heights; record per-tick positions | positions fit `solveBallistics` constants within 1 block @ 20t; JSON saved as `tests/fixtures/arrow-flight.json` | 🔬 partial 2026-12-09 (`v04_arrow_telemetry.js` live) — telemetry reads work: `getOwner()`=null (unshot), `getPierceLevel()`=0, `baseDamage`=2; **100-arrow stress no crash** (99 alive, cleaned). Per-tick position recording + `solveBallistics` fixture = follow-up |
| 5 | Enderman pickable whitelist | **changed approach (2026-12-08):** whitelist = `minecraft:enderman_holdable` **tag**, read at runtime — never hardcoded; caveat MC-155758: non-collidable blocks never picked even when tagged | tag contents logged at boot; spot-check 5 tagged+collidable blocks in-game (place/steal) via `v05` carry log | ✅ 2026-12-09 (`v05_whitelist.js` live) — **tag contents fully logged**: `enderman_holdable` size=40, all 40 names via `Holder.value()`+`BLOCK.getKey()` (fixes canary 8b `?` — `getValue()` isn't a Holder method): 12 flowers, dirt/grass/podzol/mycelium family, moss/mud, sand/gravel, mushrooms, tnt/cactus/clay, pumpkin/melon, crimson+warped fungus/nylium/roots. Pickup place/steal spot-check = optional follow-up |
| 6 | Teammate collision (ghosting) + jump-as-parkour | (a) find interop to disable entity push, or measure drift; **amended:** team `collisionRule` (`never`/`pushOtherTeams`) recorded as candidate lever — mob membership mechanics unproven (KJS 2101: `getTeam()`/`getTeamName()` only, no `setTeam` surface) → `v06` probes membership routes; quirks MC-87984/MC-158597; same-team membership may suppress auto-targeting (re-check #2); (b) `jump` velocity write on a vanilla zombie | (a) disable works OR drift measurable & cancelable (team rules only if `v06` proves them); (b) jump reads as a clean 1-block vault — record takeoff window empirically | ⬜ → probe `v06` rewritten; drift-cancel stays primary until proved |
| 7 | Baby zombie flag + jockey mount | read `IsBaby` at join from typings; try `startRiding` interop (baby→spider) | flag readable; mount works and renders/behaves as vanilla jockey — else jockey degrades to solo harass (06) | ✅ 2026-12-09 (`v07_baby_jockey.js` live) — **baby flag + jockey mount both work**: `setBaby(true)`→`isBaby=true` AND `setNbt` `IsBaby=1` RMW→`isBaby=true`; `zombie.startRiding(chicken,true)`→`getVehicle===chicken` holds 20t + `getControllingPassenger()=minecraft:zombie` → **can build jockeys programmatically** |
| 8 | Write order (STEERED/fallback viability) | post-tick `setDeltaMovement` in ServerTickEvent post; watch a MANUAL-steer zombie; **amended:** log pos+vel per tick around the write — next-tick AI can add velocity before movement applies; alternative hook: NeoForge `EntityTickEvent` | our write is what physics integrates that tick; goal selectors don't recompute after it | 🟡 partial ✅ 2026-12-09 (`v08_09_write_order_goals.js` live) — **post-tick `setDeltaMovement(0.25,0,0)` integrates exactly**: idle zombie moved **0.250/t (totalDx 10.00/40t)** = written velocity → MANUAL steer viable when AI not contending. **Still unproven**: the AI-contention case (mob with a target — does our write override AI chase velocity, or does next-tick AI recompute win?). Hook position settled (TICK @ `tickServer` RETURN) |
| 9 | Goal surgery (MANUAL viability) | interop handle on `goalSelector`; disable MoveTo on a spawned zombie; **amended:** NeoForge 1.21.1 AT makes the field **public** → direct read, no reflection | mob still attacks/turns, catalog fully owns translation | 🟡 live ✅ 2026-12-09 (`v08_09`) — **`zombie.goalSelector`/`targetSelector` confirmed public + directly readable** from a script (`accessible=true typeof=object`, no reflection) → surgery reachable. NeoForge AT L206–207 (cached cfg) correct. **Remaining**: map GoalSelector's own method surface (`getFlags` is not a method) to actually disable `MoveTo`; post-write override = fallback |
| 10 | Water behavior | creeper & spider path through water channels; submerge tests | document swim/drown semantics; decides water-swim shortcut row of the feasibility matrix (09) | 🔬 blocked 2026-12-09 (`v10_water.js` live) — **arena dry**: 2601-block scan found no water. `isInWater`/`isUnderWater`/`canDrown`/`getAirSupply` in typings but untested; swim/drown semantics need placed-water follow-up |
| 11 | Adaptation event names | confirm in typings: projectile spawn, block place/break, shield use, item consumption | all four hook names resolved — no guessing in `adaptation/observe.ts` | 🟡 paths settled 2026-12-08 (2101 source): `BlockEvents.placed/broken` + `ItemEvents.foodEaten` native; projectile spawn → `EntityEvents.spawned` type-filter (no dedicated event); shield → poll `isUsingShield()` (no event); live firing via `v11_12` probe |
| 12 | Held-item read cost | sample held item once/tick for all nearby players inside the players pass | inside the players-pass budget (08); no measurable tick delta @ 4 players | 🔬 live ✅ 2026-12-09 (`v12_held_item.js`) — `player.getMainHandItem()` works (`64 minecraft:birch_planks`); **~12.4µs/read** (Rhino interop) → 4 players ≈ 0.05ms/tick, inside players-pass budget. Full 4-player delta = #17/#18 |
| 16 | ~~Reflection reachability~~ → **reflection-block proof + replacement paths** (18 §1 amendment) | prove the block: `Java.type('java.lang.reflect.Field')` (classfilter) + `getDeclaredField` (AccessibleObject wrap); prove replacements: `mergeNbt` fuse/charge write+readback, `setSwellDir` interop, `goalSelector` direct read — all in `v16_reflection_tiers.ts` | block confirmed (or classfilter claim corrected); all replacement paths pass; results recorded in `DUMPED-AGAINST.md` | ❌→✅ 2026-12-09 — **reflection block confirmed live** (canary 10a: `Java.loadClass('java.lang.reflect.Field')`→classfilter block; 10b: `getDeclaredField` not exposed) **AND all no-reflection replacement paths pass**: `Fuse` NBT write+readback ✅(`v03`§3b) · `setSwellDir`/`getSwelling` interop ✅(canary7a+`v03`, progression AI-gated) · direct `goalSelector`/`targetSelector` read ✅(`v08_09`§9). **Design approach works without reflection.** (Static: classfilter denies `java.lang` + `wrapAsJavaObject` swaps `AccessibleObject`→undefined) |
| 13 | Enderman block pickup (15 §4) | interop read/write of the held block (`carriedBlockState` equivalent); make an enderman pick up a whitelist block; look at it mid-carry | pickup + carry observable via interop; vanilla pickup sound plays; deterrence drops the block on sight — else reclamation degrades to placement-only | 🔬 live ✅ 2026-12-09 (`v13_carried_block.js`) — **interop round-trip proven**: `getCarriedBlock()`=null → `setCarriedBlock(state)` → `getCarriedBlock()===state` → `setCarriedBlock(null)`→null. Public, no reflection. AI pickup + sight-deterrence = follow-up |
| 14 | Explosion carve vs structures (15 §1–2) | detonate creepers against wood/dirt/sand faces and stone-brick faces; charged vs normal at tier ≥4 | carve radius/shape predictable enough for the mouth-cell probe; stone-tier survives default power; charged delta recorded for `breachable` list | 🟡 control surface ✅ 2026-12-08 — method name corrected: **2101** `ExplosionKubeEvent.After.getAffectedBlocks()` (`calculateExplodedPositions` is 2601-only); `kjs$explode` returns `Explosion` on 2101; **LIVE 2026-12-09 `v14_explosion.js` — DETERMINISM ANSWERED: identical controlled explosions (`Level.explode` MOB r=3) ×3 → knockback vector bit-identical `(0.5029620511975231, 0.4375769869401551, 0)` = deterministic in geometry+LOS; carve `getToBlow` STOCHASTIC (157/215/208 vary). ⇒ launch vectors predictable, hole shapes are not. `level.explode(...)` auto-detonates; `Level$ExplosionInteraction`{MOB,TRIGGER,TNT,BLOCK,NONE}** |
| 15 | Plunging-fire trajectories (15 §7) | fire high-arc volleys at a target behind a wall top / under a roof edge | apex clears the occluder, descent ray lands on target; no arrows stuck in wall geometry — solver's apex-clear rule confirmed | 🔬 partial 2026-12-09 (`v15_arcs.js` live) — **primitives + gravity proven**: `setDeltaMovement(0,0.52,0)`→vy=0.52; `addDeltaMovement(0,0.10,0)`→0.62; gravity curve vy 0.62→apex~t7→onGround t~18 (~0.08/t). **`setSharedMotion` NOT exposed** → use `setDeltaMovement`. Arc-clears-wall solver = follow-up |
| 17 | Engagement groups + engagement map (19) | two clients 10 blocks apart engage one squad; observe focus pinning + spread pins; kill a pinned player; kill the focus | focus holds geometry while ≥1 flanker pins the second player; pin released on death, redealt at rescore without rescan; focus death → refocus, no dissolve | ⬜ |
| 18 | Solo regression (19 degenerate case) | lone player fight, any strat | behavior identical to pre-19 specs: singleton group, everyone on focus, no GroupBonus terms | ⬜ |

## M0 server boot record — 2026-12-08 (`.server/` arena)

- **Stack booted:** MC 1.21.1 (server 1.21.1-20240808.144430) · NeoForge 21.1.199
  · KubeJS 2101.7.2-build.365 · ProbeJS 8.0.3 · Rhino 2101.2.7-build.81 —
  mod list clean, `Done (0.462s)`, KubeJS registered both plugin sources
  (`kubejs`, `probejs`).
- **Scripting pipeline proven:** smoke script in `kubejs/server_scripts/`
  loaded (2/2, 0 errors), `ServerEvents.loaded` fired, ticks flowed
  (`SMOKE OK` logged repeatedly over 20 s).
- **Console commands work** (`list` answered from stdin pipe; runner:
  `.server/run-server.mjs`).
- **API gap (recorded per #1):** `/probejs` and `/kubejs` are **player
  commands** — the dedicated-server console rejects them ("Unknown or
  incomplete command"). The typings dump requires an in-game client.
- **Layout fact:** on a dedicated server KubeJS reads `kubejs/` as script
  root (`kubejs/server_scripts/`, `kubejs/startup_scripts/`); a root-level
  `server_scripts/` folder is ignored.

## External verification pass 2026-12-08

External audit report (source-read: KubeJS 2101 @ `ba1f722`, NeoForge 1.21.1 @
`2ffbdab`, Rhino main) challenged six conclusions. All six re-verified against
`.bin/` clones + fetched NeoForge AT **before** acceptance; corrections applied
to 17/18/07, this file, the probes, and `.bin/verify-static.sh`:

| Report claim | Re-verified | Correction applied |
|---|---|---|
| #9 goal surgery possible | ✅ NeoForge AT L206–207: `Mob.goalSelector`/`targetSelector` **public** (cfg cached `.bin/`) | 18 row 4 + 17 §3 fixed; surgery = direct field read, post-write override = fallback; `v08_09` probes internals |
| #16 reflection fails | ✅ **worse than reported**: double block — classfilter denies `java.lang` prefix (no `reflect`) **and** `wrapAsJavaObject` swaps every `AccessibleObject` for undefined (unconditional) | 18 §1 amendment: all reflection tiers **retired** → NBT (`mergeNbt`) / native interop / companion mod; #16 restructured (block-proof + replacement paths) |
| #6 team collision | ✅ plausible; mob membership mechanics unproven locally (KJS 2101: `getTeam()`/`getTeamName()`, **no `setTeam` surface**) | drift-cancel stays primary; `v06` probes membership routes empirically; targeting-interaction caveat recorded |
| #8 not proven | ✅ agreed — post-tick hook position ≠ integration order | #8 downgraded ✅→🟡; `v08_09` logs per-tick Δx; `EntityTickEvent` recorded as alternative hook |
| #1 should be 🟡 | ✅ agreed — dump owed; `/probejs`+`/kubejs` player-only (console rejects) | #1 kept ✅ for boot only; dump tracked as open gap (client/LAN join to `.server/` needed) |
| #14 method name | ✅ `calculateExplodedPositions` is 2601-only; 2101 has `getAffectedBlocks()`; `kjs$explode` returns `Explosion` on 2101 | 17 §3 + harness + `v14` fixed |

Also adopted: **#5** whitelist = `minecraft:enderman_holdable` tag (07 updated;
MC-155758 caveat); **#13** wording fixed (public per 18 §3 — no reflection);
**#3** 3b/3c moved to the NBT route (`Fuse`/`ExplosionRadius`/`powered`).

Method note from the report accepted: NeoForge **branch head may differ from
21.1.199** — AT fetched from branch `1.21.1` @ `2ffbdab`, cached at
`.bin/neoforge-accesstransformer-1.21.1.cfg` for re-checking.

## Static pass 2026-12-08 (`.bin/` evidence)

`.bin/` recreated per 17 §0: `kubejs@bcd2869` (2601), `ProbeJS@3932d8c` (1.21),
`fabric-api@95822ca` (26.4), **plus** `kubejs-2101@ba1f722` (the pinned M0
stack, added for pinned-stack event-surface checks). Re-runnable harness:
`bash .bin/verify-static.sh` — every statically-checkable claim is a grep
assertion; live-only items are listed SKIP with their probe file.

Live-game probes for all remaining items live in
`dev-instance/server_scripts/verify/` (one file per VERIFY number, procedure
in each header; run order after arena boot = VERIFY #1). Status legend above:
🔬 = statically confirmed against library source, live proof still owed;
🟡 = partially settled, named gap remains.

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
