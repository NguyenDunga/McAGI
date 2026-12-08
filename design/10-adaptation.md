# 10 — Adaptation (Player & Environment)

Owns how the squad **reads what the player and the world are doing and reacts
mid-fight**. Specs 00–09 score *terrain* at commit time; but a fight is dynamic
— the player draws a bow, raises a shield, pearls away, walls themselves in.
Without this layer the squad plays the same geometry against a bow hunter as
against a bare sword. This doc adds the missing loop:
**observe → tag → reactive re-score → reactive choreography.**

## The loop

1. **Observe** — `main.ts` hooks + the existing per-tick players pass read:
   held item, action events (arrow/crossbow fired, block placed/broken, pearl
   thrown, shield raised, item eaten), player velocity (existing), LOS (existing).
2. **Tag** — each observation sets/refreshes a **decaying tag** on `PlayerState`
   (state.ts). Tags are *facts with expiry*, never permanent labels — a player
   who dropped the bow 10s ago is no longer a ranged threat.
3. **Re-plan** — a tag event marks the squad dirty → `rescoreCd = 0` → immediate
   re-score on the leader's next brain phase (no waiting for `rescoreInterval`).
   Rate-limited: one reactive re-score per `config.reactiveRescoreCd` (20t) per
   squad — thrash guard.

## Player tags (`PlayerState.tags: Map<Tag, decayTicks>`)

| Tag | Set by | Decay | What it changes |
|---|---|---|---|
| `rangedTag` | bow/crossbow fired; bow held | 200t after last shot (`config.rangedDecay`) | squad prioritizes peek/cover duel geometry; skeletons value `peekLane` |
| `meleeTag` | sword/axe held; melee swing | 120t | closing strats value up; keep-range bands tighten |
| `shieldTag` | shield raised (use animation / blocked hit) | 60t after drop | frontal arrows & melee devalued → flank compositions prioritize |
| `builderTag` | player placed ≥3 blocks | 160t | player walling up → enderman seal value up; thin-wall line-clear re-scores |
| `pearlTag` | ender pearl thrown / teleport observed | 100t | LOS poll doubles for the window; cohesion re-centers on last known pos |
| `gappleTag` | golden apple / enchanted apple consumed | 300t | sustained pressure — no disengage choreography; crowd value up |

Reads are cheap: held-item sampled once per tick inside the existing players
pass; actions are KubeJS event hooks in `main.ts` (VERIFY #11).

## Scoring addition: `PlayerBonus` (cached on SquadState, like TerrainBonus)

Recomputed on tag events and rescore — never mid-step:

```
+ peekLane       +2   // cover between a ranged member and the player WITH
                      //   open sky above — the duel geometry (rangedTag)
+ duelWindow     +2   // rangedTag && player's arrow reload gap observable
+ shieldPunish   +2   // shieldTag && composition can reach the rear arc
+ sealValue      +2   // builderTag && enclosed → enderman finishes the tomb
− arrowFarmRisk  −3   // rangedTag && squad offers no cover/peek option:
                      //   mobs feeding a free bow duel = boring death (north
                      //   star says filter it statistically, not by rules)
```

Note the worked example from the design conversation: with `rangedTag` active,
a skeleton strat scores higher when it has **open sky but LOS blocked** — the
`peekLane` bonus is exactly "sky for the volley, cover for the reload".

## Reactive choreography (quirks — the catalog gains no entries)

Settled decision: adaptation adds **no registry entries** (catalog size lives
in 05/16) — it lives in behavior quirks and step-internal reactions, the
`spider_any` addon pattern (05).

### Ranged duel (`rangedTag`)

- Skeletons prioritize **peek geometry**: `peek` caller (movement/orbit) —
  strafe out from behind cover → volley → snap back inside the player's arrow
  reload gap (`config.peekWindow` ≈ 20t between shots).
- **Enderman cover assist**: when `coverInLane` is false and `rangedTag` is
  active, the enderman may place **up to 2 whitelist blocks** between shooter
  and player to create a jiggle-peek anchor — 2 placements × 4t rate limit =
  8t, inside one reload window. Full 07 plausibility rules apply (whitelist ∩
  nearby, reach chains, no player hitbox); whitelist empty nearby → the duel
  proceeds without assist, no cheating for the win.
- Shield interplay: `shieldTag` → front volleys hold fire (arrows get eaten),
  squad re-scores toward flank strats until the 60t decay expires.

### Shield (`shieldTag`)

- Zombie lane-blocks re-route to the **rear arc** (shields face the threat);
  spiders/babies take flank slots; skeletons hold fire until decay.

### Pearl / disengage (`pearlTag`)

- **No pursuit cheats** — the squad re-detects from the new position via the
  normal rescan; LOS poll doubles for 100t; cohesion re-centers on the last
  known position. Teleport escapes work; they just cost the player tempo.

### Wall-up (`builderTag`)

- Player block placement re-runs the `coverInLane` probe (existing); if the
  wall is thin (≤2 blocks), line-clear strats (`skeleton_creeper`, mortar
  family) re-score higher; if thick + enclosed, `sealValue` pushes enderman
  tomb strats. Player mining out is already handled by 07's placed-block-count
  drop detection.

## Environment × player (read-only feeds)

- Fluids the player places/buckets change probe results naturally — no special
  path.
- Player-made mistakes (lava step, fall during chase, pearl into a wall) are
  spectacle: guards never save them, terrain bonuses already favor the strats
  that bait them.
- The squad never reads player *intent* beyond observable facts (held item,
  events, position) — no inventory peeking beyond held/main hand, no NBT
  digging (R1: brain-only, vanilla-plausible reads).

## Group aggregation (19 — multiplayer)

Tags stay per-player — the group is an aggregation *view*, never a new tag
store. `bonus.ts` derives group terms from the group's live tags:

- **Majority ranged** → `crossfireValue` up (one volley set converges on the
  focus, another lanes the spread).
- **Shield-front + apple-back** (`shieldTag` and `gappleTag` on *different*
  players) → line-clear/flank preference: punch the wall, punish the heal line.
- **Any `gappleTag` in the group** → sustained-pressure doctrine: no disengage
  choreography anywhere in the squad.

Two loop changes:

- **Dirty-marking:** *any* group member's tag event marks the squad (rate
  limit unchanged — the group is one fight; a per-player rate limit would let
  a flanking healer fly under the radar).
- **Sensing:** focus LOS poll unchanged (dissolve rule keys on the focus); each
  engagement-map pin gets its own 20t LOS poll for spread-role break checks
  (budget: 08).

## State & config additions

- `PlayerState`: `tags: Map<Tag, decayTicks>`, `heldItem`, `lastShotTick`.
- `SquadState`: `playerBonus: PlayerBonus` cached beside `bonus`.
- `config.ts`: `rangedDecay` 200 · `meleeDecay` 120 · `shieldDecay` 60 ·
  `builderDecay` 160 · `pearlDecay` 100 · `gappleDecay` 300 · `peekWindow` 20 ·
  `reactiveRescoreCd` 20. All tier-presettable like existing knobs.

## Implementation breakdown (`kubejs/server_scripts/mcagi/adaptation/`)

| File | Owns |
|---|---|
| `_types.ts` | `Tag`, `TagEvent`, `PlayerBonus` |
| `observe.ts` | event capture + held-item sampling → TagEvents (budgeted) |
| `tags.ts` | decaying tag store on `PlayerState` (set/refresh/tick) |
| `bonus.ts` | `PlayerBonus` math, cached on `SquadState` |
| `duel.ts` | dirty-marking + rate limit + quirk dispatch (triggers, never implements) |

Quirk bodies stay in their owning mob modules (`mobs/skeleton.md` peek, 
`mobs/enderman.md` cover assist); `movement/orbit.ts` owns the `peek` caller.

## Tests (vitest — extends 08 list)

- Tag decay timers and refresh-on-event (pure clock math).
- Reactive re-score rate limit; dirty-marking from tag events.
- `PlayerBonus` math + tie-break stability with both bonus caches.
- `peek` controller: out-snap-back convergence inside `peekWindow`.
- Cover-assist plausibility: 07 rules enforced under tag triggers.

## VERIFY additions (M0, extends 08/09 lists)

- **#11**: KubeJS event names for projectile spawn, player block place/break,
  shield use, item consumption — confirm against typings dump.
- **#12**: per-tick held-item read cost for all nearby players — inside the
  players-pass budget.