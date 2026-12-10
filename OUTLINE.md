# Project: Insane Mobs — Hostile AI Overhaul

Give overworld hostile mobs current-Minecraft-PvP-level teamwork. Brutally unfair,
vanilla-looking, and every player death should be a **spectacle** — never a boring one-shot.

**Target:** MC 1.21.1 · **Stack:** NeoForge + KubeJS 2101.7.x + ProbeJS 8.0.3 (TypeScript) ·
**Specs:** [`design/`](design/) · This file is the index, nothing more.

## North star

> A boring death (creeper sneaks up, one-shot) is a design failure, even if it kills.

## Hard rules

1. Brain-only changes — never modify mob stats, effects, or inventory (effects only if naturally spawned).
2. No custom entities — vanilla entities only, and only where the tech needs them (arrows).
3. Enderman building may use `setBlock` but must stay vanilla-plausible (whitelist ∩ nearby blocks, reach chains).
4. No fairness enforcement — no caps, no mercy; unfair is the goal, vanilla cues (hiss, draw sound) are the only tells.
5. Assume all gamerules/default game settings.

## Features (v1)

| Feature | One line |
|---|---|
| Squad brain | Mobs within cohesion radius form squads that commit to one strat, break → regroup → rescore until dead. |
| Forced targeting | Squads hard-target any entity via `setTarget` — mobs attack anything, including teammates (for launches). |
| Ballistic archers | Skeletons fire solver-aimed **burst** volleys — arrows one at a time on different arcs to one predicted point, arrivals one i-frame window apart (each lands as the previous damage registers) with knockback-reactive aim; double always, triple (adds post-dodge arrow) on long prediction windows; crossfire volleys. |
| Shield zombies | Zombies body-block shot lines, intercept arrows, funnel the player into kill lanes. |
| Artillery creepers | Creepers are inert ammo: frozen and stationary from prime → explode (fully vanilla); *allies* fling them (airburst), charge them, or detonate them to erase cover. Squads keep attacking while the fuse burns. |
| Wrapper spiders | Spiders use vanilla gaze-freeze to lurk, climb, and orbit the player in surround geometry. |
| Boxer/builder endermen | Solo: cage the player in real mineable blocks. In squads: build approach routes while the front bait-aggros. |
| Strat catalog | 40 composition-keyed strats (solo → three 5-mob set plays → triple/siege forms → `full_squad` composite finale), registry-driven. Baby zombie variant gets its own strats. |
| Terrain warfare | Houses are targets: structure probes, chain breaches, breach-mouth funnels, enderman block theft/reclamation, reachability classes, plunging fire, anti-camp ladder (15/16). |
| Terrain-aware scoring | Strats scored by style points + live terrain (lava, ledges, cover, open sky) — best available play wins. |
| Multiplayer co-op | Groups are first-class: proximity-clustered engagement groups, focus/coverage targeting, engagement-map pins, group scoring/split/boxing rules (19). |
| Difficulty tiers | Tiers 1–5 = presets of knobs (squad cap, reaction latency, cooldowns, strat flags). |
| Config | `/mcagi` command tree only — tier, squad cap, cohesion radius, per-strat kill switches. |

## Doc map (`design/`)

| File | Owns |
|---|---|
| `00-overview.md` | Philosophy, hard-rule rationale, stack |
| `01-architecture.md` | Runtime: modpack layout, scheduler, entrypoints |
| `02-state-config.md` | State model, config schema, tier presets |
| `03-primitives.md` | The five levers (L1–L5) + solver math |
| `04-squad-brain.md` | Squad detection, commit loop, scoring |
| `05-strat-catalog.md` | Every v1 strat, steps, break conditions |
| `06-mob-files.md` | Per-mob module APIs |
| `07-enderman-boxing.md` | Boxing/build patterns + plausibility rules |
| `08-perf-testing.md` | Budgets, arena, VERIFY list, milestones |
| `09-movement.md` | Movement catalog: parkour, strafe, orbit, climb, flight, controllers |
| `10-adaptation.md` | Player/environment adaptation: decaying tags, reactive re-scoring, cover duels |
| `11-types.md` | ⭐ Canonical shared types & naming (Role, StepDef, TechKey) |
| `12-step-runner.md` | Step lifecycle runtime: policies, role binding, dispatch, budgets |
| `13-telemetry.md` | Event schema, boring-death metric, M5 effective-weight decay |
| `14-failure-modes.md` | Fail-open doctrine: never crash, never deadlock, always restore |
| `VERIFY.md` | Consolidated M0 in-game proof checklist (#1–#15) |
| `15-terrain-warfare.md` | Structure probes, demolition ladder, block pickup, reachability, anti-camp, plunging fire |
| `16-strat-expansion.md` | Catalog v1.2: 8 siege/triple keys + step upgrades to six v1.1 strats |
| `17-library-audit.md` | Static API audit: what KubeJS/ProbeJS actually expose, risk register, platform decision |
| `18-gap-resolutions.md` | Every 🔴 gap resolved vs 1.21.1 bytecode: native paths, promotions, reflection doctrine |
| `19-multiplayer.md` | Engagement groups, focus/coverage targeting, engagement map, group rules |

## Milestones (detail: `design/08`)

M0 environment + lever proof → M1 brain core → M2 archer/shield strats →
M3 artillery strats → M4 enderman/spider/composite → M5 polish & tier-5 stress.

## Decision index

Full history: git. Each line = the settled answer; rationale lives in the docs above.

- **Platform** — Fabric + KubeJS + ProbeJS; datapack/Sandstone abandoned (R7). *(superseded below)*
- **Platform (revised)** — **NeoForge · MC 1.21.1 · KubeJS 2101.7.x · ProbeJS 8.0.3** (17-library-audit §7): Fabric KubeJS is dead above 1.20.1 and ProbeJS tops out at 1.21.1, so the Fabric letter is unspellable on a current toolchain. Server-side only → the loader swap is invisible to players; MC generation is irrelevant (all physics constants are M0-fitted). The 2101 line was source-verified to carry the same interface-injection surface as KubeJS 8 (17 §8).
- **Scope** — overworld commons only: zombie, skeleton, creeper, spider, enderman.
- **Activation** — brain global & always-on, staggered `uid % 4`; no dormancy.
- **Targeting** — per-squad target; squad keeps it while ≥1 member has LOS (vanilla rules).
- **No stat mutation** — brain exploits existing stats/armor, never modifies (R1/R3).
- **No post-spawn effects** — spider stealth etc. is positioning only (R3).
- **Levers** — `setTarget` · `Arrow.shoot` · `lookAt` · `setDeltaMovement` · creeper fuse/`setCharged` (R5/R7).
- **Pathfinding policy** — hybrid, per strat step: **MANUAL** (catalog drives; movement goals suppressed via goal-selector interop, fallback post-tick velocity override) for all geometric choreography · **STEERED** (vanilla heading + catalog lateral blend) for curved approaches · **VANILLA** (free chase) for approach/re-engagement only, with terrain suicide guards (lava/ledges — never combat damage). Per-mob defaults + write-order/surgery proofs in 09.
- **Adaptation loop** — observe → decaying player tags (`ranged/shield/builder/pearl/…`) → dirty-mark → immediate re-score (rate-limited 20t) → reactive quirks (peek duels, enderman 2-block cover assist, shield rear-arc). No new catalog entries — quirks follow the `spider_any` addon pattern (10).
- **Vanilla signatures preserved** — primed creepers freeze mid-fuse (stationary + hiss), spiders stay gaze-frozen, skeletons draw before release; strats choreograph around these quirks, never fight them. A stationary fuse is an anchor: squad members keep pressuring the player so they stand next to it (00/03/05/06).
- **Creepers are inert ammunition** — a creeper never executes movement tech; it is 100% vanilla-stationary from prime → explode. Flinging a creeper is *another mob's job* (ally strike/launch + motion-at-impact, reads as vanilla knockback). All mobs gain **jump-on-demand** (parkour over terrain), and creeper blasts double as vertical **boosts** for allies via vanilla blast knockback (03/05/06).
- **Explosion determinism (M0-proved)** — blast knockback is a deterministic function of geometry + line-of-sight (bit-identical vector across identical controlled blasts), so launch/boost choreography can predict the exact impulse; block carve is stochastic (inherent `Random`), so strats design around expected carve volume, never exact hole shapes (VERIFY #14, 15-terrain-warfare).
- **Squad ghosting** — squad-affiliated mobs no longer push each other's hitboxes; angle/path math treats allies as collision-free. Drift-cancel each tick is the **primary** mechanism (no native collision-disable exists in 1.21.1 — 18) (03).
- **Skeleton volleys are general capability, fired as bursts** — not a strat feature: every skeleton fires a double burst (two arrows, **one at a time per draw cycle**, low arc then high, to one predicted point — damage lands back-to-back; simultaneous release is non-vanilla and rejected). The solver is **hit-reactive**: beat 2+ aims through the expected knockback of beat 1 (`ARROW_KB × (1 − knockbackRes)`), and arrivals are spaced one i-frame window apart (11t) so every arrow lands as damage — arrows arriving inside the 10t invulnerability window are dropped, never wasted. Triple burst (post-dodge arrow) gated on prediction confidence, `predictWindow` knob (02/03/06). *(Revised from the simultaneous-salvo reading — the vanilla tell requires one draw per arrow; revised again for knockback/i-frame reactivity.)*
- **Catalog v1.1 = 32 strats** — includes three explicit 5-mob set plays: `anvil_storm`, `full_web`, plus the `full_squad` composite (05).
- **Baby zombie variant** — baby zombies (same entity, `IsBaby` flag) get their own behavior profile inside `zombie.ts`: raider role (speed harassment, small-hitbox screen), solo `baby_zombie` strat, and the vanilla spider-jockey interaction. The pack **never spawns or converts** — variants activate only where baby zombies occur naturally (R2/R3) (02/05/06).
- **No fairness layer** — burst caps & telegraph systems rejected; vanilla cues suffice (R2/R3).
- **Strat loop** — commit → execute → break → regroup → rescore; squad only shrinks; no recruiting (R6).
- **Scoring** — designer latitude; north star = amazing deaths; telemetry tunes weights (R6).
- **Squad size** — user-config hard cap (default 6); cohesion radius config (default 20).
- **Tiers** — pure knob presets; no mercy knobs exist (R3).
- **Config UX** — `/mcagi` commands only (R1).
- **Enderman cheat** — `setBlock` allowed under strict vanilla-plausibility rules (R5).
- **Gamerules** — assume defaults, no policing (R4).
- **Perf hatch** — companion mod only if KubeJS JS-interop overhead bites (R5/R7). *(loader: NeoForge, per Platform (revised); the AT gap in 17 §6 may pull this forward for the creeper fuse.)*
- **Type canon** — `design/11` owns every cross-module type: `Role` = the five assignable slots; `'any'` is a claim-preference sentinel only; "raider" is the baby-zombie *profile* name (still role `flank`). Tech cooldowns keyed by the `TechKey` const list (11).
- **Step lifecycle** — steps gain `onEnter`/`onExit` (exactly-once, exception-safe) as the only path-policy apply/restore points; `run()` is a per-phase poll; runner budget O(members), never rescans in-step (12).
- **Execution seam (M2)** — the purity law holds with one bridge: `primitives/_types.ts` declares `EntityOps` (the five writes: `setTarget`/`shootArrow`/`lookAt`/`setMotion`/`jump`, keyed by uid/id), `StepCtx.ops` carries it, `main.ts` will be its only implementor. Every behavior is a pure plan tested headless via `spyOps`; strats may import pure helpers from `mobs/*` (no cycle) (03/11/12, plans/M2).
- **Fail-open doctrine** — every runtime fault degrades to vanilla + regroup: tick-crash guard, step timeouts, busy TTL (200t), surgery restore on all exits, invariant self-heal at rescan (14).
- **Telemetry effective weights** — boring-death decay applied as `baseWeight × max(0.40, 0.95^streak)`; registry never mutated; boring = fast kill + zero spectacle flags (13).
- **Spec surface** — `design/README.md` fixes reading order & ownership; `design/VERIFY.md` consolidates all M0 proofs (#1–#15); `tests/` carries one `.md` per planned suite (harness + 8).
- **Terrain warfare** — `StructureProbe` (house/tower/pit reads, doorCells, breachable faces) + `ReachClass` solver gate strat candidates; anti-camp ladder: breach → plunge → seal-out → bait-out; *waiting is never a strat* (15).
- **Bridge rung** — `ReachClass` gains `'bridge'` between `boost` and `plunge` (the sky-base/moat answer): enderman-built path under 07 rules, gated by **composition** (no enderman ⇒ rung absent), **geometry** (whitelist ∩ near-route; void = unbridgeable) and **attention** (never under a watched enderman; bait-box schedules it). Solver returns a tick-cost estimate; cheaper physical reach always wins on cost; buried targets are never dug — `plunge`/`sealed` → breach/seal-out (15 §3).
- **Enderman block pickup** — endermen may **take** blocks, not just place: whitelist ∩ 4-block reach, 1 per 4t, one block held at a time, vanilla deterrence drops it on sight; stolen blocks feed reclamation (tomb built from the tomb's own wall). R5 covers removal because pickup *is* the vanilla behavior (15 §4, extends 07).
- **Plunging fire is general** — the high volley arc doubles as siege fire: apex-clears-occluder trajectories into covered/roofed targets; no roof is safe; cover converts to `plungeValue`/`siegeValue`, never free (15 §7).
- **Catalog v1.2 = 40 strats** — supersedes v1.1's 32: adds triple forms (`zombie_zombie_zombie`, `skeleton_skeleton_skeleton`, `spider_spider_spider`, `creeper_creeper_creeper`) and siege keys (`skeleton_creeper_creeper`, `spider_creeper_creeper`, `zombie_creeper_creeper`, `enderman_spider`) + step upgrades to six v1.1 strats (16).
- **Misdirection by truth** — no fake cues ever (no phantom hiss/draw sounds, no NBT lies); misdirection is real actions arranged (real peels, real cooldowns, real breaks). Fabricated tells would make deaths *unfair*, which the north star forbids (15 §8).
- **Gap resolutions** — all library gaps closed without a bridge mod (18, bytecode-verified on 1.21.1): `setTarget`, creeper swell API (`setSwellDir` prime/defuse), `getCarriedBlock`/`setCarriedBlock`, `isBaby`/`setBaby`, `startRiding`, `AbstractArrow.setOwner` all public; drift-cancel + post-write override promoted to primary; **bounded-reflection doctrine** (M0-proved, graceful fallbacks) for fuse length, charge, goal surgery; default fuse = vanilla 30t with choreography-staggered strikes.
- **Multiplayer doctrine** — the pack fights groups, not duelists: players cluster into engagement groups (single-linkage, `groupRadius` 20, rescan-only). Squads keep one vanilla **focus** target — L1 is single-entity — as the geometry anchor, while the **engagement map** deals `shield`/`flank` pins across the group (`splitMinSquad` 4; range/demo stay converged). Group scoring terms (`pincer`/`crossfireValue`/`splitValue`, `boxCoverageGap` penalty), split-box pattern, per-assignee LOS, refocus-on-focus-death (no dissolve while the group lives). Solo players are singleton groups — pre-19 behavior is the degenerate case (19).- **Operator console** — the `mcagi` CLI (terminal transport, mineflayer bot, log tail) is **retired**; everything it did lives in-game as `/mcagi` subcommands (`devops/`, design/20): arena macros (`spawn`/`prep`/`clear`), help/onboarding pages, scenario run/verify walks, fail-open error inspection. `/mcagi` is the only operator surface — there is no external tooling, and anyone who can join the server can run, test, and debug the mod.
