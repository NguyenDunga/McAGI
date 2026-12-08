# 18 — Gap Resolutions (every 🔴 from 17, resolved)

`17-library-audit.md` flagged five hard gaps. This doc resolves **all of them
without a bridge mod** — OUTLINE's "v1 is 100% KubeJS scripts" stance survives.
Every answer below was verified against **MC 1.21.1 bytecode** (the chosen
stack's target), not memory or wiki:

**Evidence trail:** NeoForge 1.21.x patch files (real signatures) → Mojang
official mappings (`server.txt`, member names) → `javap -p` on the obfuscated
1.21.1 server-jar classes (visibility). Members are cited as
`mojangName(obfName)`.

> **Amendment 2026-12-08** (external audit, verified against kubejs-2101 @
> `ba1f722` + NeoForge AT @ `2ffbdab`): **script-level reflection retired**
> (§1 — classfilter + AccessibleObject wrap); goal-selector fields **public
> via NeoForge AT** (row 4); team `collisionRule` recorded as collision
> candidate (row 5); fuse/charge moved to the **NBT route** (§2, §4). Full
> trail in `design/VERIFY.md` → "External verification pass 2026-12-08".

---

## Resolution table

| # | Gap (17 §6) | 1.21.1 reality (verified) | Resolution |
|---|---|---|---|
| 1 | **L1 `setTarget`** | `Mob.setTarget(LivingEntity)` — **public** (NeoForge patch on `Mob`/`EnderMan`; `getTarget()` public) | ✅ **Native Rhino call** on the event's entity object. No reflection. VERIFY #2 demotes to smoke test |
| 2 | **L5 creeper fuse** | `Creeper.setSwellDir(int)` — **public**; `getSwellDir()` **public**; `getSwelling(f)` **public**; `isPowered()` **public**; vanilla `tick()` auto-explodes at `maxSwell` (private `explodeCreeper()` never needs calling) | ✅ **Native swell API**: prime = `setSwellDir(1)` (vanilla hiss + flash + swell), defuse = `setSwellDir(0)`, detonation = vanilla fuse expiry, awareness = `ExplosionKubeEvent`. See §2 for fuse-length/charge upgrades |
| 3 | **Enderman carried block** | `getCarriedBlock()` — **public**; `setCarriedBlock(BlockState)` — **public** | ✅ **Fully native** — reclamation ledger (15 §4) reads/writes the held block directly; no reflection, no AT |
| 4 | **Goal surgery (MANUAL)** | `Mob.goalSelector` / `targetSelector` — protected in vanilla mappings, but **NeoForge 1.21.1's access transformer makes both PUBLIC** (accesstransformer.cfg L206–207, verified 2026-12-08 @ `2ffbdab`; cached `.bin/neoforge-accesstransformer-1.21.1.cfg`) | 🟡 **Surgery is reachable**: direct field read — no reflection (blocked anyway, §1 amendment). GoalSelector *internals* (priority map / flags) may still be private → probe `v08_09`; post-write override (09 fallback #2) stays the fallback |
| 5 | **Ghosting / collision** | **No `noPush` field exists in 1.21.1** (verified: zero matches in `Entity` mapping); `isPushable()` / `push(...)` are public but not disable-hooks. **Amendment:** vanilla team `collisionRule` (`never` / `pushOtherTeams`) is a second lever — but mob team-membership is unproven: KJS 2101 exposes `getTeam()`/`getTeamName()` (EntityKJS:349–357), **no `setTeam` surface** → probe `v06` | 💀 **Drift-cancel remains primary** until `v06` proves mob team rules work; team rules recorded as candidate upgrade (quirks: MC-87984, residual lag MC-158597; same-team membership may suppress auto-targeting → re-check #2 semantics before adopting) |

## Secondary items (also closed)

| Item | Resolution |
|---|---|
| **Arrow-fired detection** (`rangedTag`) | ✅ `EntityEvents.spawned` targeted at `minecraft:arrow` (arrows spawn on shot) + `AbstractArrow.setOwner(Entity)` — **public** → owner attribution native |
| **`IsBaby` read** | ✅ `Zombie.isBaby()` / `setBaby(boolean)` — **both public** |
| **Jockey mount** | ✅ `Entity.startRiding(Entity)` / `startRiding(Entity, boolean)` exist (vanilla cross-package callers → public; dump confirms) |
| **Shield-raise detection** | ✅ `ItemEvents.rightClicked` (shield item) + held-item poll (`getMainHandItem` public) — the 60t decay model needs no sustained-state API |
| **ProbeJS / tsgo** | ✅ Closed by the stack decision (17 §7): ProbeJS 8.0.3 ↔ KubeJS 2101.7.2 is the officially paired line; keep `tsc` as escape hatch (tsgo caveat in 17 §5) |
| **Entity leave/despawn** | No event exists (confirmed) → liveness poll at rescan (40t, cheap) — as designed in 01 |

---

## 1. Reflection doctrine (RETIRED 2026-12-08 — replacement paths)

> **Amendment 2026-12-08 (external audit, verified against kubejs-2101 @
> `ba1f722`): script-level reflection is structurally BLOCKED on this stack.**
> Two independent walls, both in KubeJS source:
> 1. **Classfilter** — `kubejs.classfilter.txt` denies the `java.lang`
>    **prefix** (short allow-list: Number/String/Character/wrappers/Runnable/
>    Iterable/Comparable/Object/StringBuilder + friends). `java.lang.reflect`
>    is not on it → `Java.type('java.lang.reflect.*')` is invisible to scripts
>    (`KubeJSContext.visibleToScripts` → `ClassFilter.isAllowed0`; the
>    prefix-match branch is the only one active).
> 2. **AccessibleObject wrap** — `KubeJSContext.wrapAsJavaObject` swaps **every
>    `AccessibleObject`** (Field/Method/Constructor) for `undefined` with a
>    console error "Reflection access denied". Unconditional — not
>    filter-configurable.
>
> **Consequence:** all three reflection tiers below are unreachable from
> KubeJS scripts. They are **retired as script paths**. Replacement ladder:
> 1. **NBT** — `EntityKJS.kjs$getNbt`/`kjs$setNbt`/`kjs$mergeNbt`
>    (kubejs-2101 EntityKJS:393–422) covers fuse-length (`Fuse`,
>    `ExplosionRadius`) and charge (`powered`).
> 2. **Native interop** on vanilla-public methods (swell API, carried block,
>    goalSelector — the last one public via NeoForge AT).
> 3. **Companion mod** (Java-side, outside the script filter) only if a
>    future spec demands more; not planned for M0–M3.
>
> The two facts that once made reflection look admissible remain true at the
> JVM level (NeoForge runtime exposes Mojang-mapped names; `net.minecraft.*`
> lives in the unnamed module) — they simply never reach script code.
>
> VERIFY #16 is restructured accordingly: prove the block + prove the
> replacement paths (`v16_reflection_tiers.ts`).

1. **Names**: the NeoForge 1.21.1 runtime exposes **Mojang-mapped names**
   (ProbeJS dumps runtime classes — its whole workflow, incl. production packs
   like ATM10, depends on this; `@RemapForJS` in KubeJS is a JS-alias
   mechanism, not a production remapper).
2. **Access**: `net.minecraft.*` classes are loaded by the FML classloader in
   the **unnamed module** — `setAccessible(true)` on their members is
   permitted by the JVM without `--add-opens` (JDK strong encapsulation binds
   `java.*` modules, not game classes).

**Doctrine** (binding on every reflection use):

- **Bounded** — a fixed, enumerated list of members (below), never dynamic
  scanning of unknown classes.
- **Named & dumped** — every member is confirmed against the M0 typings dump
  before first use (`typings/DUMPED-AGAINST.md` records the pair).
- **Proven at M0** — VERIFY #16 runs one script exercising all three tiers;
  a failure degrades the feature gracefully, never crashes (14-*.md).
- **Graceful fallback always** — each tier below names its no-reflection path.

### The bounded member list (1.21.1)

| Member (mojang) | Obf | Kind | Tier purpose | Fallback if reflection fails |
|---|---|---|---|---|
| ~~`Creeper.maxSwell` (`cd`), `.swell` (`cc`)~~ | ~~private int fields~~ | ~~fuse length~~ | **RETIRED — blocked (§1).** Replacement: NBT `Fuse`/`ExplosionRadius` via `mergeNbt` (stored fuse; live swell progress not exposed) |
| ~~`Creeper.DATA_IS_POWERED` (`c`)~~ | ~~private static accessor~~ | ~~charge (tier ≥4)~~ | **RETIRED — blocked (§1).** Replacement: NBT `powered` via `mergeNbt`, or vanilla public `setCharged(boolean)` |
| `Mob.goalSelector` (`bW`) | protected → **public via NeoForge AT** (cfg L206) | goal surgery | **Direct field read — no reflection needed**; internals may still be private → probe `v08_09`; post-write override stays fallback |

## 2. L5 fuse — the settled choreography API

```ts
// primitives/fuse.ts — implementation contract (03 L5 updated accordingly)
prime(creeper, _ticks?)  → setSwellDir(1)            // vanilla hiss+flash begins
defuse(creeper)          → setSwellDir(0)            // abortable fuse (new capability!)
swellState(creeper)      → getSwellDir()/getSwelling()// public reads for choreography
onExploded(pos)          → ExplosionKubeEvent listener // squad awareness, funnel timing
```

- **Fuse length default = vanilla (30t).** Strats that specified custom fuses
  (35–55t) reschedule their strikes instead: the launcher strike window is
  choreographed around the vanilla fuse, not the other way round. Custom
  lengths: **NBT route** (`Fuse`/`ExplosionRadius` + `mergeNbt` — stored fuse;
  reflection retired, §1 amendment) — M0-proved or dropped, no mid-project
  ambiguity.
- **New capability this unlocks:** `defuse()` — a *interrupted* fuse (swell
  starts, then cancels) is a legitimate feint under the misdirection doctrine
  (15 §8): the hiss is real, the cancellation is real, the player's panic
  response is real.
- **Charge (tier ≥4)**: NBT `powered` via `mergeNbt` (or vanilla public
  `setCharged(boolean)`) — reflection retired (§1 amendment). If neither
  behaves in `v03` 3c: tier-4 spectacle shifts to blast-boost choreography
  (03 L5 already sanctions any detonation as a boost pad).

## 3. Spec touch-ups triggered by this doc

- **03 L5** — fuse contract re-expressed on the swell API (§2 above); custom
  fuse lengths demoted to reflection-upgrade knob.
- **03/09 ghosting** — drift-cancel promoted to **primary** (no entity-level
  disable exists; the interop-disable branch of the contract is deleted, not
  just fallback). Team `collisionRule` recorded as candidate upgrade pending
  the `v06` probe (row 5 amendment).
- **09 pathpolicy** — override primary / surgery via the **NeoForge-public**
  goalSelector field (no reflection; §1 amendment).
- **15 §4 reclamation** — implementation note: ledger reads `getCarriedBlock()`
  directly; native, rate limit unchanged.
- **10 adaptation** — `rangedTag` source settled: `EntityEvents.spawned`@arrow
  + held-item poll; `shieldTag` via rightClicked + poll.

## 4. VERIFY list changes

- **#2** (setTarget) — demoted to smoke test (visibility proven at bytecode
  level); keep one in-game confirmation for the KubeJS object plumbing.
- **#3** (creeper) — restructured (2026-12-08 amendment): **3a** native swell
  prime/defuse/explosion event; **3b** fuse-length via NBT (`Fuse`/
  `ExplosionRadius` + `mergeNbt` — reflection retired, §1); **3c** charge via
  NBT `powered` / `setCharged`. Each tier independent; 3a alone is sufficient
  for M1–M3.
- **#16** — restructured (2026-12-08 amendment): **no longer a reflection
  reachability proof** (reflection is blocked, §1). Becomes: prove the block
  (classfilter + AccessibleObject wrap) **and** prove the replacement paths
  (`mergeNbt` fuse/charge write + read-back, `setSwellDir` interop,
  goalSelector direct read) in one session; results recorded in
  `typings/DUMPED-AGAINST.md`.
- **#13** (enderman pickup) — demoted: accessors proven public; in-game check
  reduces to "deterrence drop behaves as expected".
- **#6** (collision) — first half closed by §6 above (no API exists): drift-
  cancel is primary by decision; the jump-as-parkour half stands.

## 5. What remains genuinely open

Only two items, both intentional:

1. **M0 in-game confirmations** — bytecode visibility ≠ KubeJS plumbing
   behavior; VERIFY #1–#4 run against the real dev-instance as planned.
2. **tsgo maturity** — 17 §5 caveat; `tsc` escape hatch stands.

Nothing in the spec catalog (00–16) is blocked by a library gap anymore.