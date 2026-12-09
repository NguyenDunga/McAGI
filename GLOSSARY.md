# Glossary

Canonical vocabulary for the whole repo. If a doc uses one of these words, it
means exactly this. Terms not listed here have no hidden meanings.

## Core concepts

| Term | Meaning |
|---|---|
| **Squad** | A group of affiliated mobs (≤ `squadCap`) sharing one target and one committed strat. Formed by proximity (cohesion radius), shrinks only — no recruiting. |
| **Strat** | A named set play keyed by squad composition (`zombie_skeleton_creeper`). 32 in v1. One strat executes at a time per squad. |
| **Step** | One phase of a strat's execution. Steps advance on completion, break on failure/timeout. |
| **Role** | One of five assignable slots: `shield`, `range`, `demo`, `flank`, `utility`. `'any'` is a claim preference only (11). |
| **Quirk** | A passive reactive behavior inside a mob module (peel, intercept, hesitation). Quirks are not catalog entries. |
| **Addon** | Behavior reacting to squad state without a registry entry — the `spider_any` wrap-layer pattern. |
| **Tier** | 1–5 difficulty presets — pure knob presets (caps, latency, cooldowns). No mercy knobs exist. |
| **Lever / L1–L5** | The five primitives: L1 forced targeting, L2 ballistic arrows, L3 rotation, L4 motion, L5 fuse. All "AI" is built from these. |
| **Variant / profile** | Same entity type with a distinguishing flag (`IsBaby`); its own behavior profile *inside* the mob's file. |
| **Phase / stagger** | `uid % 4` scheduling: only one phase group's work runs per tick (01). |
| **Cohesion radius** | Blocks within which an unaffiliated mob joins an existing squad (default 20). |

## Movement vocabulary (09)

| Term | Meaning |
|---|---|
| **Ghosting** | Squad mobs don't push/get pushed by each other; all geometry math treats allies as collision-free. Enforced by interop disable or per-tick drift-cancel. |
| **Path policy** | Who drives a mob's movement: **VANILLA** (free chase), **STEERED** (vanilla heading + catalog lateral blend), **MANUAL** (catalog only, movement goals suppressed). Declared per step. |
| **Parkour kit** | On-demand jump-based traversal: `vault`, `stairHop`, `scramble`, `dropControl`, `squeezeCheck`, `blastBoost`, `stuckBreak`. Athletic over routed. |
| **Blast boost** | Using a friendly creeper blast's vanilla knockback as a vertical boost pad for allies. |
| **Guards** | Terrain-suicide probes (lava/ledge/fire) active in VANILLA/STEERED only; never guard combat damage; yield to hazard-herding strats. |
| **Wrap / orbit slot** | Spider surround geometry: hold an angular slot at r=2 around the player; N spiders take N slots. |
| **Peek** | Skeleton duel geometry: strafe out from cover → volley → snap back inside the arrow reload gap. |
| **Anvil** | Two-melee-mob herding: alternate body-blocks/knockback so the player is pinned *between* them. |
| **Funnel** | Steering the player toward one open lane (skeleton fire lane, fuse, or exit). |

## Combat vocabulary (03/05)

| Term | Meaning |
|---|---|
| **Inert ammunition** | Law: a creeper never executes movement tech — 100% vanilla-stationary from prime → explode. |
| **Launcher** | The *other* mob that moves a primed creeper by striking it (melee or arrow) so motion-at-impact reads as vanilla knockback. |
| **Fling / motion-at-impact** | The launch mechanic: striker's hit applies the `flingCreeper`-solved velocity to the primed creeper. |
| **Double / triple volley (burst)** | Skeleton default attack: two arrows fired one at a time (low then high arc) to one predicted point, arrivals spaced one i-frame window apart so each lands as the previous damage registers — chip damage back-to-back; beat 2+ aim is knockback-reactive (`ARROW_KB × (1 − knockbackRes)`); triple adds the post-dodge arrow when the tracking window ≥ `predictWindow`. Never a simultaneous salvo (non-vanilla), never i-frame-wasting. |
| **Airburst** | Creeper detonated overhead via launcher arc. |
| **Mortar** | Vertical pop + horizontal steer + overhead drop (skeleton_zombie_creeper). |
| **Trapdoor** | Detonation under the player's feet destroying floor blocks (lava/ledge terrain). |
| **Line-clear** | Detonating the cover block in a shot lane, then firing through the new lane. |
| **Boxing / tomb / sealed room** | Enderman `setBlock` patterns: full cage, wall+build single seam, or box around player + fuse. |
| **Gaze-freeze** | Vanilla spider rule (still when watched) — exploited as rhythm, never fought. |
| **Swell API** | The native creeper fuse surface (18): `setSwellDir` prime/defuse, `getSwellDir`/`getSwelling` reads, vanilla fuse expiry, `ExplosionKubeEvent` awareness. |
| **Jockey** | Vanilla spider-jockey form: baby zombie riding a spider (pending VERIFY #7). |
| **Spectacle flag** | Recorded set-play event (launch, seal, airburst, …) marking a kill as non-boring (13). |

## Adaptation vocabulary (10)

| Term | Meaning |
|---|---|
| **Tag** | A decaying observable fact about the player (`rangedTag`, `shieldTag`, `builderTag`, `pearlTag`, `gappleTag`, `meleeTag`) — facts with expiry, never permanent labels. |
| **PlayerBonus** | Scoring terms derived from tags (peekLane, duelWindow, shieldPunish, sealValue, −arrowFarmRisk). |
| **Dirty-mark** | Tag event → `rescoreCd = 0` → immediate re-score, rate-limited to one per `reactiveRescoreCd`. |
| **Reactive rescore** | The rate-limited immediate re-score triggered by dirty-marking. |

## Terrain-warfare vocabulary (15/16)

| Term | Meaning |
|---|---|
| **StructureProbe** | Cached read of the player's surroundings: kind (open/house/tower/pit/natural), wall faces, roof, doorCells, breachable faces, wall thickness. |
| **doorCells** | Air cells at floor level in a wall face — entrances/exits; sealing them is the seal-out rung. |
| **Breach / breach mouth** | A wall face destroyed by a positioned creeper detonation; the air cells it leaves are the mouth. |
| **Chain breach** | Staggered detonations at successive faces/depths — each blast opens the next lane. |
| **Breach-mouth funnel** | Payoff step: melee funnels through the mouth while ranged take plunging fire into the room. |
| **ReachClass** | Cheapest way the squad can reach the player's stand point: walk / parkour / squeeze / climb / boost / plunge / sealed. Gates strat candidacy. |
| **Anti-camp ladder** | No-safe-corner doctrine: breach → plunge → seal-out → bait-out. Waiting is never a strat. |
| **Plunging fire** | High-arc volley whose apex clears the occluder and lands on a covered/roofed target — no roof is safe. |
| **Pickup / held ledger** | Enderman block theft: whitelist ∩ reach, 1 per 4t, one block carried, tracked in the plan's ledger; deterrence drops it on sight. |
| **Reclamation** | Enderman stripping a player structure and rebuilding it as the squad's tomb/seal — deconstruction by theft. |
| **Misdirection by truth** | Only real actions are used to deceive (real peels, real cooldowns, real breaks); fake cues are banned forever. |

## Multiplayer vocabulary (19)

| Term | Meaning |
|---|---|
| **Engagement group** | Players single-linkage-clustered within `groupRadius` at rescan — one fight. A solo player is a singleton group; every rule treats both identically. |
| **Focus** | The squad's single vanilla target (L1 is one-entity): the highest-threat group member. Anchors all geometry — orbits, wraps, fuses, boxing, volley convergence, LOS/dissolve rules. |
| **Assignee / engagement map** | Per-mob pin (`MobState.assignee`, dealt at commit): `shield`/`flank` spread across the group, `range`/`demo` stay on the focus. |
| **Split** | Spreading melee pressure across ≥2 group members. Emergent first (group wider than `cohesionRadius` → separate squads), engagement-map residual second; gated by `splitMinSquad`. |
| **GroupBonus** | Scoring terms from group shape: `pincer`, `crossfireValue`, `splitValue`, `boxCoverageGap` — cached on the squad like TerrainBonus. |
| **Split-box** | Enderman pattern walling off the seam between the focus and their nearest ally — divides the group into duels (07). |
| **Refocus** | Focus dies → squad re-targets the nearest live group player and rescores; dissolve only when the group is empty. |

## Ops vocabulary

| Term | Meaning |
|---|---|
| **TerrainBonus** | Cached terrain scan per squad: lavaNear, ledgeNear, coverInLane, openSky, enclosed, crowd. |
| **Boring death / boring streak** | Fast kill (< `boringKillTicks`) with zero spectacle flags; consecutive boring kills decay a strat's effective weight (13). |
| **Effective weight** | `baseWeight × max(0.40, 0.95^boringStreak)` — decay is reversible and never mutates the registry. |
| **Kill switch** | Per-strat on/off flag (`/mcagi strat <key> on|off`). |
| **Fail-open** | Doctrine: every runtime fault degrades to vanilla + regroup; never crash the tick, never deadlock, never leave a mob half-modified (14). |
| **busy / TTL** | Mid-tech lock on a mob (e.g. creeper in flight); watchdog force-clears after 200t. |
| **techCd / TechKey** | Per-tech cooldown map on `MobState`; all gates flow through it (11). |
| **rescan / rescore** | rescan = global squad re-detection (every `rescanInterval`); rescore = per-squad strat re-pick (every `rescoreInterval` or dirty-mark). |
| **VERIFY #n** | An M0 in-game behavioral proof — `design/VERIFY.md` is the single checklist. |
