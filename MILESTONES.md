# MILESTONES.md — Project Execution Ledger

Status of the **entire making process**: pipeline, cross-cutting tracks,
milestone cards, risk register, results log. `design/08` owns *what* each
milestone is; this file owns *where we are and what unblocks what*;
`plans/<M>/README.md` owns per-milestone work packages; `OUTLINE.md` owns
settled decisions. Update at every milestone boundary and gate result.

**Legend:** ✅ done · 🔶 in progress · ⬜ not started · 🚧 gated (named below)

---

## 1. Pipeline

```
design v1.2 ─► M0 proof ─► M1 brain core ─► M2 soft-command ─► M3 artillery
  (✅ specs)     (✅ closed)   (✅ closed)     (✅ closed)      (🔶 code-done)
                                                       │
     release ◄── M5 polish ◄── M4.5 siege ◄── M4 utility ◄┘
                                            (🔶 code-done)
```

Why this order: M0 proves every API name before code trusts one · M1's commit
loop must exist before real strats are worth writing · M3's artillery executes
through M2's ops seam and fling solver · M4's boxing/wrap score against M3's
non-zero terrain · M4.5 sieges upgrade working M4 set plays · M5's weight
decay needs telemetry from real strats and adaptation needs behaviors to
react to.

## 2. Cross-cutting tracks

| Track | Owns | State |
|---|---|---|
| **T1 Arena** | `.server/` + `dev-instance/` world (design/08 §arena); every arena gate runs here | ✅ `main/` wired; arena + **in-game acceptance** (`/mcagi verify m1`) green |
| **T2 Typings** | ProbeJS dump freshness; repo dump must be refreshed from the live 808-file dump (VERIFY #1); recorded in `typings/DUMPED-AGAINST.md` | 🚧 repo dump is the stub PoC — **the single biggest unblock** |
| **T3 Perf** | 08 budget table enforced by code shape; **perf gate** after M2 (20-mob combat ≤ ~10% tick) → companion-mod hatch decision | ✅ measured 2026-12-10 — JS ≈ 3% of budget, **no hatch** |
| **T4 Telemetry** | `telemetryLog` fills from M1; boring-death metric + effective-weight decay (design/13) land M5; log-only until then | 🔶 log-only live |
| **T5 Docs** | specs own *what*, `CONVENTIONS.md` owns *how*, plans own *order*; module done = spec/plan/test docs match code | ✅ per change |

## 3. Milestone cards

### M0 — Environment & levers proof — ✅ closed 2026-12-09

Pinned stack booted; VERIFY #1–#16 answered or fallback-settled.
**Result:** 7✅ / 8🔬 / 1⛔ / 2👤 (`design/VERIFY.md`) — design logic
validated live. Key: cross-species `setTarget` (#2); blast knockback
deterministic, carve stochastic (#14); reflection blocked, NBT/interop
replacements pass (#16); baby+jockey (#7); carried-block round-trip (#13).
**Residues carried forward:** #4 telemetry fixture (M2 constant fit) ·
#6 collision (drift-cancel primary) · #8/#9/#10/#11/#15 (M3/M4) ·
#17/#18 two-client (M5).

### M1 — Brain core — ✅ arena-verified (2025-12-09)

Commit loop, dead-code-free by construction: `state/`, `config/`, `strat/`,
`brain/`, `tick/` — tests green, build clean. `main/` wiring landed
(`main.ts` + `registry/world/ops/commands` split) and deploys via
`npm run bundle` (tsc ES5 lowering → esbuild concat) into
`.server/kubejs/server_scripts/mcagi.js` — ProbeJS is typings-only.
Live arena (`.server/arena-run.mjs`): inject → 12 mobs → 2 squads of 6 →
leader squash → re-election (uid0→uid1) → full `/mcagi` plan (dump/tier/
config-validated/strat killswitch/reload) — 22 command echoes, zero handler
errors. Rhino runtime constraints proven + encoded (strict mode, no spread,
no iterator protocol in bundles — `Map.forEach` materialization, see
`scripts/tsconfig.bundle.json`).
**Gates:** [x] build [x] tests (215/215) [x] `main/` (T2) [x] arena (T1)
[x] real player (`dungnj`, 2025-12-09) [x] **automated bot acceptance**.
Live bug classes fixed en route: role binding ran after `pickBest` (fresh
squads committed nothing — `loop.ts` binds preference roles pre-score);
`ConsoleJS.error` takes exactly one arg (fail-open logger was killing ticks);
`Entity.setDeltaMovement` is Vec3-only in 1.21.1 and Rhino can't construct one
— set motion via the entity's own `getDeltaMovement().add(...)` instance.
**Automated (no human):** `/mcagi verify m1` — the in-game acceptance walk
(design/20): prep → clear → spawn 6 zombies around the operator → dumps →
killswitch → clear → dissolve, 6 checks reported in chat from the capture
bus. The retired CLI's mineflayer bot topology (payload-channel registration,
`invalid_player_data` kicks, console-vs-bot sources) is gone with `tools/cli/`;
the operator is a real player, so the proofs it needed a bot for are definitional.

### M2 — Soft-command strats — ✅ closed 2026-12-10

`zombie`, `skeleton`, `zombie_skeleton`; L1–L4 through the **ops seam**
(`plans/M2/README.md`); ballistic solver regression-locked; volleys are
**bursts** (one arrow per draw, arrivals one i-frame window apart so damage
lands back-to-back; salvo rejected as non-vanilla, solver knockback-reactive);
triple-volley gate built, unfired until adaptation (M5).
**Gates:** [x] build [x] tests (308/308) [x] perf gate measured → **no hatch**
(20-mob combat, JS ≈ 1.6ms/tick ≈ 3% of the 50ms budget; JFR profile kept at
`.server/perf-m2.jfr`) [x] OUTLINE ops-seam line.

### M3 — Artillery strats — 🔶 code-complete, arena pending

L5 fuse (`setSwellDir` + NBT `Fuse`/`powered`, tier ≥4 charge — M0-proven);
real terrain scan (≤40 spot probes, TerrainBonus leaves zero); fling solver
goes live (`busy` in flight). Strats: `creeper`, `zombie_creeper`
(launch/trapdoor), `skeleton_creeper` (airburst/line-clear),
`skeleton_skeleton_creeper`, `skeleton_zombie_creeper` (mortar).
**Plans:** file-level pairs landed — `primitives/fuse.plan.md`+`fuse.test.md`,
`terrain/terrain.plan.md`+`terrain.test.md` (new folder), M3 sections in
`mobs/` and `strat/` pairs.
**Gates:** [x] build [x] tests (145/145) [ ] arena launches observed (±2t
arrival) [ ] terrain scan ≤ budget (arena probe) · OUTLINE line if settled moved.

### M4 — Utility strats — 🔶 code-complete (arena pending)

`movement/` catalog (design/09); enderman boxing (design/07 plausibility);
spider wrap (gaze-freeze exploited); baby raider + jockey; set plays
`anvil_storm`/`full_web`; composite `full_squad`; all remaining v1.1 keys.
**Catalog reaches 32.**
**Plans:** module pair landed — `movement/movement.plan.md`+`movement.test.md`
(new module, WP1; harness gains `mockWorld`), M4 sections in `mobs/` and
`strat/` pairs (WP2–WP5). M4-only contract change: `EntityOps` grows
`place`/`clear`/`ride`. v1.2 boundary: `enderman_spider` + 6 triple-siege
keys are M4.5 (design/16), not here.
**Landed:** WP1–WP6 code — `movement/` (8 files + suite), `mobs/` enderman
build stack (`boxgen`/`boxplan`/`buildledger`/`buildrun`), spider wrap,
baby raider; 23 strat keys appended (catalog 32, gate test). Findings
encoded in the plan docs: `strat/composition.ts` type/variant gate in
`candidates()`; `enderman_squad` roles = utility+shield+range; exit paths
never orphan a build (`dissolveWithExit`, `teardownSquadBuild` dead-builder
fallback, sweep teardown).
**Gates:** [x] build [x] tests (214/214) [x] catalog-count = 32 · [ ] arena
one set play per family · enderman builds reverse cleanly on break (arena).

### M4.5 — Siege & triples (catalog v1.2) — ⬜

StructureProbe + ReachClass (design/15); chain-breach/funnel steps; enderman
pickup/reclamation (#13); plunging-fire rule (#15 wall-clear fit); 8 siege/
triple keys (design/16) + step upgrades to six v1.1 strats. **Catalog = 40.**
**Gates:** build/tests · reachability suite · arena breach→plunge→seal-out ·
catalog-count = 40.

### M4.5 — Siege & triples (catalog v1.2) — 🔶 code-complete (arena pending)

StructureProbe + ReachClass (design/15) landed as pure modules; the 8
siege/triple keys appended (**catalog = 40**, gate test pins it); 16-step
upgrades to four v1.1 strats gated on `structure !== null`. Enderman
pickup/reclamation seam (`mobs/reclaim.ts`) ready for the M5 builderTag
activation. Chain-breach/reclaim upgrades needing live probe-watching
deferred to the arena pass (recorded in `plans/M4.5/README.md`).
**Gates:** [x] build · [x] tests (271/271 — structure 12, reach 14,
reclaim 7, strat M4.5 +13) · [x] catalog-count = 40 · [ ] arena
breach→plunge→seal-out · no arrows stuck in wall geometry (#15).

### M5 — Polish & release — ⬜

Telemetry effective weights (design/13); adaptation loop live (design/10 —
**triple volley fires for real here**); engagement map + multiplayer
(design/19, VERIFY #17/#18 two-client); tier-5 stress; perf-gate verdict;
docs; release as modpack instance.
**Gates:** VERIFY all ✅ or fallback-recorded · boring-death metric trending
down · two-client pass · build/test green · packaged instance boots clean.

## 4. Risk register

| Item | Blocks | Mitigation |
|---|---|---|
| ~~Repo typings dump = stub PoC~~ | ~~`main.ts`, all in-game behavior~~ | **RESOLVED** — `tsconfig.json` repointed at the live `.client/.probe/@package` dump; arity traps it caught are encoded in M1's log |
| ~~`main.ts` unwritten~~ | ~~M1 close~~ | **RESOLVED** — `main/` five-file split landed, arena + bot verified |
| VERIFY #4 fixture missing | solver constants provisional | Constants regression-locked; fit swaps numbers, never solver code |
| #6 no `setTeam` surface | ghosting fidelity | Drift-cancel primary (settled); `v06` probe optional |
| KubeJS JS↔Java overhead unknown | companion-mod hatch | Perf gate at M2 arena; budgets enforced by shape meanwhile |
| #17/#18 need 2nd client | M5 multiplayer | Solo regression is the guaranteed floor |

## 5. Gate results log (append-only)

- **2026-12-08/09 — M0 closed.** VERIFY 7✅/8🔬/1⛔/2👤; design logic
  validated live; fallbacks settled (`design/VERIFY.md`).
- **2026-12-09 — M1 code gate passed.** build ✓ · tests ✓ 56/56 (state 9,
  config 8, strat 10, brain 21, tick 8). Arena pending — typings block.
- **2026-12-09 — M2 opened.** Plans landed: `plans/M2/README.md`,
  `primitives/` + `mobs/` plan/test pairs. Milestone plan indexes for M3–M5
  written; `MILESTONES.md` established as the process ledger.
- **2026-12-09 — volley semantics revised: burst fire.** Simultaneous
  double-release rejected as non-vanilla (one draw = one arrow); arrows now
  release one at a time per attack cycle on different arcs with clustered
  arrivals (hits back-to-back). Settled in `OUTLINE.md`; 03/05/06 + GLOSSARY +
  M2 plan docs updated in the same change.
- **2026-12-09 — volley solver made hit-reactive.** Two gaps closed in 03 L2:
  (1) beat 2+ now aims through beat 1's expected knockback
  (`ARROW_KB × (1 − knockbackRes)`, friction-decayed; new `PlayerState.
  knockbackRes`, default 0); (2) arrivals spaced one i-frame window (11t) —
  the previous 1–3t "cluster" would have landed arrows inside the vanilla
  10t invulnerability window (zero damage). Specs + M2 plans updated in the
  same change.
- **2026-12-09 — M2 code gate passed.** `npm run build` ✓ (check-limits +
  tsgo) · `npm test` ✓ **110/110** (state 9, config 8, strat 16, brain 21,
  tick 10, primitives 29, mobs 17). Landed: ops seam (`EntityOps`/`NULL_OPS`,
  `StepCtx.ops`), primitives (solver + burst + rotation + motion + aggro),
  mobs (zombie lane, skeleton burst brain), strats `zombie` / `skeleton` /
  `zombie_skeleton`, `PlayerState.knockbackRes`, tech-cd decay in tick.
- **M3 opened — plans landed.** File-level pairs, M1/M2 style: WP1
  `primitives/fuse.plan.md`+`fuse.test.md` (the M3-only contract change:
  `EntityOps` grows `prime`/`defuse`/`charge`; `strikeDelay`/`remainingFuse`
  timing math); WP2 new `terrain/` module (≤40-probe budget, injected
  `TerrainProbe`); WP3 M3 section in `mobs/` pair (inert law by construction);
  WP4 M3 section in `strat/` pair (five artillery keys, registry append-only,
  solo < pair < triple). VERIFY #3 AI-gate caveat encoded as a strat-order
  law + prime-after-anchor test lock. Harness: L5 `spyOps` + counting
  `fakeProbe` (land with WP1/WP2).
- **2026-12-10 — M3 code gate passed.** `npm run build` ✓ (check-limits +
  tsgo) · `npm test` ✓ **145/145** (fuse 8, terrain 12, mobs 19, strat 29,
  + M1/M2 suites). Landed: L5 seam (`EntityOps.prime/defuse/charge` +
  `NULL_OPS`), `primitives/fuse.ts` (`remainingFuse`/`strikeDelay`/charge
  gate), `terrain/` module (≤40-probe `scanTerrain` + `safeScan` fail-open),
  `mobs/creeper.ts` (inert law by construction), strats `creeper` /
  `zombie_creeper` / `skeleton_creeper` / `skeleton_skeleton_creeper` /
  `skeleton_zombie_creeper` (registry 9 keys, solo < pair < triple), harness
  L5 `spyOps` + `order` log + `fakeProbe`. Arena residues: swell AI-gate
  under pressure, ±2t fling arrival, NBT fuse/charge live, carve volume.
  Review fix: boost2 re-aim is a clamp-safe short-horizon correction (a
  full-arrival solve goes unreachable as the fuse burns).
  Review find encoded in `strat.plan.md`: repeating beats live in ONE looping
  step (a never-completing step starves everything behind it).
  Perf gate still 🚧 (arena, T1/T2 blocked on typings refresh).
- **2026-12-10 — M4 opened — plans landed.** Module pairs, M3 style: WP1
  `movement/movement.plan.md`+`movement.test.md` (new `movement/` module:
  caller catalog over raw L4, 7-file split, post-write-override-primary
  policy enforcement, ≤40-probe budget; harness gains `mockWorld`). WP2–WP4
  M4 sections in the `mobs/` pair (enderman `boxplan` — plausibility as pure
  data + deterrence + exact-reverse teardown; spider wrap geometry — freeze
  never fought; baby raider profile — never spawn/convert). WP2/WP5 M4
  sections in the `strat/` pair (23 new v1.1 keys → catalog 32 as a gate
  test; registry append order solo < pair < triple < set-play < composite;
  `EntityOps` grows `place`/`clear`/`ride` — the M4 fuse-precedent contract
  change). v1.2 boundary locked: `enderman_spider` + 6 triple-siege keys are
  M4.5 (design/16), not M4 — `plans/M4/README.md` index corrected; missing
  `skeleton_skeleton` added to WP5. `tests/plausibility.md`,
  `tests/movement.md`, `tests/ghosting.md` design cases fold into the module
  pairs (module-folder convention).
- **2026-12-10 — M4 implemented — code-complete (214/214).** WP1 `movement/`
  landed (8 files: funnel/clamps core, locomotion, orbit slots, parkour +
  hitbox profiles, climb, path policies, suicide guards; `mockWorld` harness).
  WP2 enderman build stack (`boxgen`/`boxplan`/`buildledger`/`buildrun` +
  `buildrun.md`): plausibility as pure predicates, ≥4t rate limit, gaze
  suspension >5s breaks, exact-reverse teardown. WP3 spider wrap (freeze
  never fought; opposite slots). WP4 baby raider (dart/decoy/ride + degrade).
  WP5: 23 strat keys appended — **catalog 32, gate test pins it**. Findings
  encoded in plan docs: `strat/composition.ts` (type/variant gate in
  `candidates()` — roles alone collided once flank/utility landed);
  `enderman_squad` = utility+shield+range; **exit paths never orphan a
  build** (`dissolveWithExit` on every dissolve path, `teardownSquadBuild`
  dead-builder fallback via ledger owner meta, kill-switch sweep tears down);
  `brain/lifecycle.ts` split (size rule). Remaining: arena observation.
- **2026-12-09 — M1 fully verified, human-in-the-loop eliminated.** `dungnj`
  live session passed (squad formation/cap, kills tracked, `/mcagi` lines in
  chat, clean leave/rejoin). Then automated: `scripts/bot-run.mjs` (mineflayer
  4.39) joins a real bot player — KubeJS payload channels registered in the
  configuration phase (`minecraft:register`, `custom=true`; else
  `invalid_player_data` kick) — and drives the 9-check acceptance walk:
  **9/9 green, twice, from any cwd** (`npm run bot-test`). Proves live what
  vitest can't: real `PlayerEvents`, real positions, real chat delivery,
  zero `op failed` (Vec3 motion fix holding), strat commits + step ticks +
  re-commit after timeout (telemetry=2).
- **2026-12-10 — M4.5 implemented — code-complete (271/271).** WP1
  `terrain/structure.ts` (StructureProbe ≤16 probes: wallFaces/roofAbove/
  doorCells/breachable/thickWalls; `BlockSample.id` optional — unknown ⇒
  conservative not-soft; `config.SOFT_BLOCKS`). WP2 `terrain/reach.ts`
  (closed ReachClass ladder — no-cheat law type+runtime locked; bridge rung
  composition/material/buried gates; tick-cost model). WP3 `mobs/reclaim.ts`
  (whitelist ∩ 4-block reach, ≤1/4t, one held block, deterrence drop,
  bounded reclaimPlan; ledger = buildledger sibling). WP4 `strat/siege.ts`
  (ladderRung/faceAim/sealCells/funnelCenter) + upgrades to solo creeper,
  spider_creeper, zombie_skeleton, full_squad (structure-null gated —
  pre-M4.5 behavior byte-identical). WP5: 8 keys appended — **catalog 40**;
  CLI FALLBACK schema synced; registry array split to `strat/catalog.ts`,
  cached-read shapes to `state/reads.ts` (size rule). WP6: three new suites
  + strat M4.5 section (siegeTerms 15 §5 pairing incl.); scan order now
  ring → structure → column → lane (40-probe budget degrades coverInLane
  first). Scoring: `siegeTerms` (siegeValue/plungeValue/wastedFuses/
  reachFit/reachMismatch — penalty never ban). Deferred to arena/M5:
  probe-watched chain-breach loop, builderTag-gated reclamation, enderman
  native carry (18), arena breach→plunge→seal-out observation.
- **2026-12-10 — Operator console remodelled in-game; CLI retired.**
  `tools/cli/` (mcagi.mjs, repl, mineflayer transport, scenarios, help
  pages) and `design/20-cli.md` deleted; `mineflayer` dep + `cli`/`bot-test`/
  `verify` npm scripts gone. Everything it did is now `/mcagi` subcommands
  served by `kubejs/…/devops/` (design/20-operator-console.md): `help`
  (12 curated pages + drift guard), `spawn`/`prep`/`clear` arena macros,
  `scenarios`/`run`/`verify` (tick-driven engine, capture-bus checks,
  tellraw PASS/FAIL report), `errors [n]` (fail-open ring bus replacing
  `tail --errors`). `main/chat.ts` is the only impure wiring (delivery +
  `Server.runCommand` effects + tick pump). M1 walk re-proved in-game:
  form → commit → killswitch → clear → dissolve, 6 checks; quit-dissolve
  stays with manual arena + M5 two-client gate. 308/308 vitest, bundle green.
- **2026-12-10 — real server stood up in `.server/`.** Portable Temurin JDK
  21.0.13.1 (zip-extract, no installer) in `.jdk/` · NeoForge 21.1.268
  (installer `--installServer`) · KubeJS NeoForge 2101.7.2-build.381 +
  Rhino 2101.2.8-build.91 (Modrinth, the pinned pair) · brain bundle deployed
  (`npm run bundle`). Boot: `Done (6.07s)`, `/mcagi schema` answers from
  console, 32-key catalog live. Supervised by `scripts/server-run.mjs`
  (console channel = append to `.server/console.cmd`).
  **Stack note (flagged):** KubeJS logs `ArchitecturyIntegration … does not
  have required mod 'architectury' loaded, skipping` — the **Architectury API
  mod is missing from the pinned stack**. Non-fatal server-side today; revisit
  before any integration surface that needs it.
- **2026-12-10 — M2 perf gate measured → M2 closed.** 120s JFR profile
  (portable JDK `jcmd`, `profile` settings) over 20-mob zombie/skeleton combat:
  3–4 squads executing (`zombie` / `skeleton` / `zombie_skeleton` /
  `zombie_skeleton_skeleton`), tps 20.0, zero fail-open errors. Server-thread
  samples with KubeJS/Rhino frames = 33.3%; server thread ≈ 9.5% busy of wall
  → **JS ≈ 1.6ms/tick ≈ 3% of the 50ms tick budget — under the ~10% gate.
  Companion-mod hatch stays shut.** Evidence: `.server/perf-m2.jfr`.
  Measurement harness was throwaway (offline-mode + temp mineflayer bot, both
  reverted; bot doctrine stays retired — the gate is a measurement, not a
  product). Residue: solo-combat only; re-measure when M3 terrain load lands.
- _(next: M3/M4/M4.5 arena gates; M5)_