# 17 — Library & API Capability Audit

Static source audit of the runtime stack **before** M0 spends dev-instance
time. Question answered per line: *does the library actually expose what the
specs require, and by what path?* Evidence = the clones in `.bin/` (see §0),
not wiki memory. Where the answer is "no clean path", the row names the
fallback and the decision it forces.

Status legend: ✅ native (KJS-surfaced) · 🟡 interop-only (Rhino reflection on
vanilla methods — likely works, must be proved) · 🔴 gap (no path or weak path
— decision/fallback required) · 💀 dead end.

---

## 0. Evidence base (`.bin/` clones, audited 2026-12)

| Clone | Branch/commit | What it is |
|---|---|---|
| `kubejs` | `2601` @ bcd2869d | KubeJS **8.0.x** for MC **26.1.2** (NeoForge) — the current line |
| `ProbeJS` | `1.21` @ 3932d8c | ProbeJS **8.0.x** typings dumper — targets MC **1.21.1** + KubeJS `2101.7.2` |
| `fabric-api` | `26.4` @ 95822caa5 | Fabric API for MC 26.4 — Fabric itself is alive on 26.x |
| `kubejs-2101` | `2101` @ ba1f722 | KubeJS **2101.7.x** for MC **1.21.1** (NeoForge) — the *pinned* M0 line; added 2026-12-08 for pinned-stack event-surface checks (VERIFY #11) |
| `rhino` | main @ c08084e | Rhino fork (latvian) — cloned 2026-12-08 for script-reflection-limit evidence (18 §1 amendment); external audit read `c285e99` (2101.2.8), pack pins **2101.2.7-build.81** — minor drift, noted |
| `neoforge-accesstransformer-1.21.1.cfg` | fetched 2026-12-08 (branch `1.21.1` @ `2ffbdab`) | NeoForge access transformer — proves `Mob.goalSelector`/`targetSelector` **public** (L206–207); also the check that #9 is reachable |

## 1. The ecosystem matrix (the load-bearing finding)

| MC version | KubeJS | Loader | ProbeJS | Loader |
|---|---|---|---|---|
| 26.1.2 | **8.0.8** (current) | **NeoForge only** | ❌ none | — |
| 26.3 | branch `2603` cut, unreleased | NeoForge | ❌ none | — |
| 1.21.1 | 2101.7.x | NeoForge | **8.0.3** | NeoForge |
| 1.20.1 | 2001.6.5-build.26 | **Fabric** (+Neo/Forge) | 6.0.0 | Fabric+Neo/Forge |

- **Fabric KubeJS is dead above 1.20.1.** `kube-mods/KubeJS-Fabric` last push:
  2020 (MC 1.16). Every KubeJS ≥ 1.21 tag is `-neoforge-`.
- **ProbeJS above 1.21.1 does not exist** (latest Modrinth build: 8.0.3 →
  1.21.1, NeoForge).
- Fabric API for 26.4 exists — the loader isn't the problem; **the scripting
  stack is**. This contradicts OUTLINE's settled "Fabric + KubeJS + ProbeJS"
  line and forces the platform decision in §7.
- Silver lining: the pack is **server-side only** — players install nothing.
  A Fabric→NeoForge *server* swap is invisible to every player.

## 2. Architecture note: KubeJS 8 is not the KubeJS the specs assume

KubeJS 8 replaced wrapper classes (`ServerEntity`, `MonsterEntity`, …) with
**interface injection**: `interfaces.json` maps ~60 vanilla classes to `*KJS`
interfaces (`EntityKJS`, `LevelKJS`, `LivingEntityKJS`, …) mixed in at build
time. Events hand **vanilla objects with KJS methods attached** — there is no
`ServerEntity` type to import.

Spec impact (applies after the §7 decision, on whichever line is chosen):

- `state.ts`'s `entity: ServerEntity` (02) must be retyped against the M0
  typings dump — the type is whatever the dump says the event payload is.
- `design/01`'s "ProbeJS typings are ground truth" holds, but the dumper's
  version support is now part of the platform decision (§7).
- KubeJS 8 ships an optional `interfaceInjectionData` maven artifact —
  possibly first-party typing data (M0 question: does it replace ProbeJS on
  26.x?).

## 3. Lever-by-lever audit (against KubeJS 8 / `2601` source)

> **Amendment 2026-12-08** (external audit, re-verified against `.bin/`):
> rows below are corrected in place where the original audit was wrong —
> goal surgery (NeoForge AT), collision (team `collisionRule` candidate),
> reflection (blocked from scripts — 18 §1 amendment), #14 method name
> (2101 vs 2601), carried block (public interop, no reflection). Full trail:
> `design/VERIFY.md` → "External verification pass 2026-12-08".

| Need (spec) | Path found | Evidence | Status |
|---|---|---|---|
| **L1** `setTarget` cross-species | No KJS surface. Rhino reflection on vanilla public `Monster.setTarget` — scripts hold live entity objects, so direct method calls resolve | no `target` hit in `core/`; Rhino interop live (`script/KubeJSContext*`) | 🟡 VERIFY #2 |
| **L2** arrow spawn | `level.createEntity(EntityType)` + `level.spawnEntity(type, callback)` — arrows are just `EntityType`; flight via motion setters; `owner` via vanilla public field | `core/LevelKJS.java:131,140` | ✅ (owner 🟡) |
| **L2** solver math | Pure TS — zero library dependency | — | ✅ |
| **L3** rotation | `setRotation(yaw,pitch)`, `getYRot/getXRot`, `setPositionAndRotation` | `core/EntityKJS.java:331-340` | ✅ |
| **L4** motion writes | `setMotionX/Y/Z` + getters (componentwise; TS wraps a Vec3 helper). `setX/Y/Z` + `teleportTo` **exist** — forbidden by doctrine (velocity is law), noted so nobody "helpfully" uses them | `core/EntityKJS.java` | ✅ |
| **L4** jump on demand | One `setMotionY` write — same path as any motion | — | ✅ |
| **L5** creeper fuse write | **No KJS API, no access-transformer entry** (`accesstransformer.cfg` has zero creeper/monster lines). Fuse field is private — and **script reflection is blocked** (18 §1 amendment: classfilter denies `java.lang` prefix; `wrapAsJavaObject` swaps AccessibleObjects for undefined). **NBT route** covers fuse length + charge: `Fuse`/`ExplosionRadius`/`powered` via `EntityKJS.kjs$mergeNbt` (kubejs-2101:393–422). Live swell progress stays vanilla-only | `core/` grep: empty; AT cfg: empty; NBT surface verified on 2101 | 🔴→🟡 VERIFY #3 (NBT path) |
| **L5** detonation fallback | `level.explode(x,y,z,ExplosionProperties)` — fully scriptable arbitrary blasts (**2101: returns `Explosion`**; void on 2601) — **and** `ExplosionKubeEvent.After.getAffectedBlocks()` on **2101** (`calculateExplodedPositions()` is 2601-only) + remove/clear (surgical demolition control!) | `core/LevelKJS.java:117`, `level/ExplosionKubeEvent.java` (2101 @ L101; 2601 @ L102–118) | ✅ but ⚠️ loses creeper hiss/flash (spectacle tell) |
| **07/15** `setBlock` (build/seal) | `level.getBlock(pos).setBlockState(state, flags)` + `getBlockState()` probes | `level/LevelBlock.java:136-165` | ✅ |
| **15** enderman `carriedBlockState` | **No reflection needed** — `getCarriedBlock()`/`setCarriedBlock()` proven **public** at bytecode level (18 §3); direct interop call. (Script reflection is blocked anyway — 18 §1 amendment; the "no AT entry" note was about the KJS surface only) | 18 §3 evidence trail | ✅ VERIFY #13 (live check only) |
| **06** `IsBaby` read | Reflection on vanilla public `isBaby()` | — | 🟡 VERIFY #7 |
| **06** `startRiding` (jockey) | Reflection on vanilla public `startRiding` | — | 🟡 VERIFY #7 |
| LOS poll (brain) | `canEntityBeSeen(LivingEntity)` + `rayTrace()` | `core/LivingEntityKJS.java` | ✅ |
| Held-item sample (10) | `getMainHandItem`, `isHoldingInAnyHand(pred)` | `core/LivingEntityKJS.java` | ✅ VERIFY #12 easy |
| Goal surgery (09 MANUAL) | KubeJS AT empty — but **NeoForge 1.21.1 AT makes `Mob.goalSelector`/`targetSelector` PUBLIC** (cfg L206–207 @ `2ffbdab`) → direct field read, no reflection. GoalSelector *internals* may still be private → probe `v08_09`; post-write override stays fallback | NeoForge AT fetched 2026-12-08; `v08_09` probe | 🟡 VERIFY #9 |
| Ghosting collision-disable (03) | No entity-level API; **vanilla team `collisionRule` (`never`/`pushOtherTeams`) is a candidate lever** — mob team-membership unproven (KJS 2101: `getTeam()`/`getTeamName()` only, no `setTeam` surface) → probe `v06`; drift-cancel stays primary until proved | external audit 2026-12-08; `v06` probe | 💀→🟡 VERIFY #6 |
| **Script-level reflection** (18 §1 tiers) | **BLOCKED, twice over**: `kubejs.classfilter.txt` denies `java.lang` prefix (no `reflect` allow) **and** `KubeJSContext.wrapAsJavaObject` swaps every `AccessibleObject` for undefined ("Reflection access denied") — unconditional | `kubejs.classfilter.txt`; `script/KubeJSContext.java` (2101) | 💀 → NBT / native interop / companion mod (18 §1 amendment) |
| Write timing (09/12) | `ServerEvents.TICK` fires at `tickServer` **RETURN** = post-tick by construction | `core/mixin/MinecraftServerMixin.java:97` | ✅ VERIFY #8 structurally settled |

## 4. Event mapping (10/01/12 hooks → real events)

| Spec hook | KubeJS 8 event | Status |
|---|---|---|
| Mob join/register | `EntityEvents.spawned` (targeted by `EntityType`) | ✅ |
| Mob death | `EntityEvents.death` | ✅ |
| Mob **leave/despawn** | **no event exists** → liveness poll (`isAlive`) at rescan (every 40t, cheap) | 🔴→poll |
| Player join/quit | `PlayerEvents.loggedIn` / `loggedOut` | ✅ |
| Per-tick player velocity sampling | `PlayerEvents.tick` (per player) | ✅ |
| `/mcagi` command tree | `ServerEvents.command` / `commandRegistry` / `basicCommand` (native command events) + `PlayerEvents.chat` fallback | ✅ |
| Arrow fired (`rangedTag`) | no projectile event; `EntityEvents.spawned` targeted `minecraft:arrow` fires on shot | 🟡 VERIFY #11 |
| Block placed/broken (`builderTag`) | `BlockEvents.placed` / `broken` (targeted by block) | ✅ |
| Shield raised (`shieldTag`) | no use-item event; `ItemEvents.rightClicked` (shield item) covers the raise-click; sustained "raised" state = poll `isUsingShield()` (vanilla public interop — reflection blocked, 18 §1 amendment) | 🟡 |
| Apple consumed (`gappleTag`) | `ItemEvents.foodEaten` | ✅ |
| Explosion (demolition, 15) | `ExplosionKubeEvent` — cancellable, editable block positions | ✅ |
| Hurt events (`interceptArrow` telemetry) | `EntityEvents.beforeHurt` / `afterHurt` | ✅ |

## 5. Toolchain audit (ProbeJS / tsgo)

- **ProbeJS 8.0.x** (README v8.0 + clone): tsgo-compatible declarations,
  in-game GUI dump, `require()` → `Java.loadClass()` conversion built in
  (tsgo lacks language plugins — ProbeJS compensates with the GUI + a
  tsserver plugin for `Java.loadClass` typings).
- **But**: shipped builds target **1.21.1 NeoForge only**; nothing for 26.x.
- ProbeJS README is candid that tsgo ("TypeScript Native") is **not fully
  implemented** — `01-architecture`'s `tsgo --noEmit` workflow assumes it
  works well enough today; re-verify at M0, keep `tsc` as fallback.
- KubeJS 8's optional `interfaceInjectionData` artifact may carry first-party
  type data — **M0 question**: does it substitute for ProbeJS on 26.x?

## 6. Risk register (ranked)

> **RESOLVED — `18-gap-resolutions.md` closes every item below**, verified
> against MC 1.21.1 bytecode (NeoForge patches + Mojang mappings + javap):
> native swell API for L5, public carried-block accessors, drift-cancel and
> post-write-override promoted to primary, bounded-reflection doctrine for the
> rest. This register is kept as the audit record; 18 owns the resolutions.
> **Amended 2026-12-08:** the reflection doctrine was retired (script
> reflection blocked — 18 §1 amendment); fuse/charge moved to the NBT route;
> goal surgery rides the NeoForge-public field. See 18 + `VERIFY.md` →
> "External verification pass 2026-12-08".

1. **Platform trilemma (§1/§7)** — Fabric is dead for modern MC; OUTLINE's
   settled stack line must change. Blocking M0.
2. **L5 creeper fuse 🔴** — the spectacle hinges on *vanilla-looking* creeper
   detonation, and there is no clean API. Options: (a) companion-mod AT for the
   fuse field (pulls the perf-hatch mod forward — it's tiny), (b) reflection
   gamble on the private field, (c) `level.explode()` fallback (full control,
   but no creeper body/hiss → tell quality drops). **M0 decision, VERIFY #3.**
3. **`carriedBlockState` 🔴** — reclamation (15 §4) depends on a private
   field. Fallback: reclamation degrades to placement-only building.
4. **Goal surgery 🔴** — expected outcome of VERIFY #9: unavailable → the
   post-write override (09 fallback #2) is the primary MANUAL mechanism. Specs
   already carry this fallback; it gets promoted.
5. **ProbeJS 26.x gap** — typings strategy unresolved on the 26.x line (§5).
6. **tsgo maturity ⚠️** — workflow assumes it; keep `tsc` escape hatch.

## 7. The platform decision (→ OUTLINE) — **DECIDED: Option A**

| Option | Stack | Pros | Cons |
|---|---|---|---|
| **A** | **NeoForge · MC 1.21.1 · KubeJS 2101.7.x · ProbeJS 8.0.3** | Only stack where the *full typed toolchain exists today*; ProbeJS↔KubeJS versions officially paired; tsgo-compatible | MC two generations behind; KubeJS-2101 API surface needs the same audit re-run (wrapper-era vs KJS-8 era differences possible) |
| **B** | NeoForge · MC 26.1.2 · KubeJS 8.0.8 | Latest MC per OUTLINE ambition; audited surface (§3–4) is exactly this line; 26.3 branch imminent | **No ProbeJS** — typings from KubeJS artifact (unproven) or waiting; KubeJS 8 line is young (8.0.0 → 8.0.8 churn) |
| **C** | Fabric · MC 1.20.1 · KubeJS 2001.6.5 · ProbeJS 6.0.0 | Keeps OUTLINE's Fabric letter | Oldest stack; pre-KJS-8 API (this audit's evidence doesn't apply); ProbeJS without tsgo |
| **D** | Wait for KubeJS 26.3 / ProbeJS 26.x / Fabric revival | Nothing decided badly | Project stalls; Fabric revival has no signal (repo dead since 2020) |

**DECIDED — Option A: NeoForge · MC 1.21.1 · KubeJS 2101.7.x · ProbeJS 8.0.3.**
Rationale: the pack's mechanics are version-agnostic (every physics constant is
M0-fitted anyway), the server-side-only design makes the loader invisible to
players, and "typed ground truth, no gambling" is the project's core
philosophy — only option A guarantees it on day one with an officially paired
KubeJS↔ProbeJS version (ProbeJS 8.0.3's own build pins `kubejs_version=2101.7.2-build.365`).

Post-decision actions: OUTLINE decision line added (superseding the Fabric
line); §8 below records the 2101 re-verification; `02`'s entity references get
retyped against the first typings dump at M0.

## 8. Re-verification against the chosen line (`2101` branch, MC 1.21.1)

Spot-checked via raw source on the `2101` branch after the decision — the
chosen stack carries the **same interface-injection architecture** as the
audited `2601` line, so §3–4 apply unchanged:

- `interfaces.json` present; `core/*KJS.java` interface family present.
- `EntityKJS`: `setMotionX/Y/Z` + getters, `setRotation(yaw,pitch)`,
  `setPositionAndRotation`, `teleportTo` (forbidden by doctrine — noted).
- `LevelKJS`: `getBlock` probes, `kjs$explode(x,y,z,ExplosionProperties)`
  (**returns `Explosion`** on this line — richer than 2601's void),
  `spawnEntity(EntityType, callback)`.
- `LivingEntityKJS`: `getMainHandItem`/`setMainHandItem`, held-item accessors.
- Same gaps carry over: no `target`, no creeper-fuse surface, no AT entries —
  the §6 risk register (fuse 🔴, carriedBlockState 🔴, goal surgery →
  override-primary, drift-cancel primary) stands unchanged for 2101.

Full-file re-audit of `2101` happens naturally at M0 against the ProbeJS
typings dump (VERIFY #1).