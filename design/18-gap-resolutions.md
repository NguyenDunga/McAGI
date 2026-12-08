# 18 — Gap Resolutions (every 🔴 from 17, resolved)

`17-library-audit.md` flagged five hard gaps. This doc resolves **all of them
without a bridge mod** — OUTLINE's "v1 is 100% KubeJS scripts" stance survives.
Every answer below was verified against **MC 1.21.1 bytecode** (the chosen
stack's target), not memory or wiki:

**Evidence trail:** NeoForge 1.21.x patch files (real signatures) → Mojang
official mappings (`server.txt`, member names) → `javap -p` on the obfuscated
1.21.1 server-jar classes (visibility). Members are cited as
`mojangName(obfName)`.

---

## Resolution table

| # | Gap (17 §6) | 1.21.1 reality (verified) | Resolution |
|---|---|---|---|
| 1 | **L1 `setTarget`** | `Mob.setTarget(LivingEntity)` — **public** (NeoForge patch on `Mob`/`EnderMan`; `getTarget()` public) | ✅ **Native Rhino call** on the event's entity object. No reflection. VERIFY #2 demotes to smoke test |
| 2 | **L5 creeper fuse** | `Creeper.setSwellDir(int)` — **public**; `getSwellDir()` **public**; `getSwelling(f)` **public**; `isPowered()` **public**; vanilla `tick()` auto-explodes at `maxSwell` (private `explodeCreeper()` never needs calling) | ✅ **Native swell API**: prime = `setSwellDir(1)` (vanilla hiss + flash + swell), defuse = `setSwellDir(0)`, detonation = vanilla fuse expiry, awareness = `ExplosionKubeEvent`. See §2 for fuse-length/charge upgrades |
| 3 | **Enderman carried block** | `getCarriedBlock()` — **public**; `setCarriedBlock(BlockState)` — **public** | ✅ **Fully native** — reclamation ledger (15 §4) reads/writes the held block directly; no reflection, no AT |
| 4 | **Goal surgery (MANUAL)** | `Mob.goalSelector` / `targetSelector` — **protected final** fields (obf `bW`/`bX`) | 🟡 **Two tiers**: post-write override (09 fallback #2) stays **primary** (zero API); surgery upgraded via bounded reflection on the protected field — GoalSelector internals settle at M0 from the typings dump |
| 5 | **Ghosting / collision** | **No `noPush` field exists in 1.21.1** (verified: zero matches in `Entity` mapping); `isPushable()` / `push(...)` are public but not disable-hooks | 💀 **Confirmed**: drift-cancel (03 shared contract) is promoted from fallback to **primary**. No spec loss — it was always the designed mechanism |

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

## 1. Reflection doctrine (the bounded upgrade path)

Three resolutions above carry a 🟡 reflection tier. Reflection is admissible
here because of two verified facts about the chosen stack:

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
| `Creeper.maxSwell` (`cd`), `.swell` (`cc`) | private int fields | fuse length | **Vanilla 30t fuse + choreography-staggered strikes** (zero reflection — default) |
| `Creeper.DATA_IS_POWERED` (`c`) | private static accessor | charge (tier ≥4) | **Skip charged creepers**; tier-4 spectacle via blast boosts instead |
| `Mob.goalSelector` (`bW`) | protected final field | goal surgery | **Post-write override** (09 fallback #2) — primary anyway |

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
  lengths remain available as the reflection upgrade (table §1) — M0-proved or
  dropped, no mid-project ambiguity.
- **New capability this unlocks:** `defuse()` — a *interrupted* fuse (swell
  starts, then cancels) is a legitimate feint under the misdirection doctrine
  (15 §8): the hiss is real, the cancellation is real, the player's panic
  response is real.
- **Charge (tier ≥4)**: reflection upgrade on `DATA_IS_POWERED` + public
  `EntityData.set`; failing that, tier-4 spectacle shifts to blast-boost
  choreography (03 L5 already sanctions any detonation as a boost pad).

## 3. Spec touch-ups triggered by this doc

- **03 L5** — fuse contract re-expressed on the swell API (§2 above); custom
  fuse lengths demoted to reflection-upgrade knob.
- **03/09 ghosting** — drift-cancel promoted to **primary** (no native disable
  exists; the interop-disable branch of the contract is deleted, not just
  fallback).
- **09 pathpolicy** — override primary / surgery reflection-upgrade (matches
  §1 table).
- **15 §4 reclamation** — implementation note: ledger reads `getCarriedBlock()`
  directly; native, rate limit unchanged.
- **10 adaptation** — `rangedTag` source settled: `EntityEvents.spawned`@arrow
  + held-item poll; `shieldTag` via rightClicked + poll.

## 4. VERIFY list changes

- **#2** (setTarget) — demoted to smoke test (visibility proven at bytecode
  level); keep one in-game confirmation for the KubeJS object plumbing.
- **#3** (creeper) — restructured: **3a** native swell prime/defuse/explosion
  event; **3b** reflection fuse-length write; **3c** charge via
  `DATA_IS_POWERED`. Each tier independent; 3a alone is sufficient for M1–M3.
- **#16** (new) — reflection reachability proof: one script exercising all
  three bounded tiers (§1) in one session; results recorded in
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