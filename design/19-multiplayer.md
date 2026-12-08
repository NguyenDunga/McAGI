# 19 — Multiplayer Co-op Doctrine

The pack is built for groups, not duelists — but every spec so far was written
as if the fight were 1vN. On any real server, players fight in fireteams. This
doc makes the group first-class: how a squad *reads* a group of players, whom
it engages when, and how set plays, scoring, and building change when the
enemy comes in a pack. Solo behavior is the degenerate case — a lone player
is a group of one, and every rule below reduces exactly to the pre-19
behavior (VERIFY #18 proves the regression).

Ownership: this doc owns engagement grouping, focus/coverage targeting, the
engagement map, group scoring terms, group rules for boxing/funnels, and
per-assignee sensing. It *extends* — never replaces — 04 (loop), 10 (tags),
07 (boxing), 15 (terrain), 13 (telemetry), 02/11 (state & types).

## Engagement groups

Clustering runs in the same rescan pass as squad detection (04) — every
`rescanInterval` (40t), never per-tick:

- Input: live players in `state.players`.
- **Single-linkage clustering:** two players share a group iff connected by a
  chain of steps each ≤ `groupRadius` (default 20.0). Result:
  `PlayerState.group: number` (cluster id, monotonic; `-1` = none).
- A solo player is a **singleton group**. No rule branches on group size 1 —
  the engagement map below handles size naturally.
- Cost: O(P²) distance checks at rescan only, P = online players (≤ ~20 →
  ≤ 400 checks per 40t — budget line in 08). No join/leave bookkeeping:
  deaths, quits, and respawns fall out of the next clustering.
- No mod/party reads: proximity *is* the party. A server with a party mod
  gets identical behavior; nothing here reads party state (vanilla-plausible
  reads only).

Groups are the unit of *engagement*, not of loyalty: squads still form
mob-side (cohesion is a mob property, 04 unchanged). A wide group simply
means more squads form, and the engagement map handles the residual inside
each squad.

## Focus & coverage (platform truth)

L1 is single-entity: `setTarget` takes exactly one entity (18). "One target
per squad" therefore stays true at the API level — what changes is its
meaning:

- **Focus** = the squad's `target`: the highest-threat player in the group —
  scored by tags (`gappleTag`, `shieldTag`, `rangedTag` weights) + closeness
  to the squad centroid. Tie-break: nearest, then uuid.
- The focus anchors **geometry** — everything that must converge on one
  point: orbit/wrap centers, fuse anchors, boxing cells, volley convergence,
  LOS polls, and the dissolve rule (all unchanged, evaluated on the focus).
- **Coverage** = every other group member gets *pinned* by some squad member
  through the engagement map. Vanilla aggro does the rest — L1 is a per-mob
  call, so pointing part of the squad at player B while the focus anchors
  player A's geometry is a legal primitive composition (03).

## Engagement map (dealt at commit, redealt at rescore)

At strat commit (04 SCORING) the brain deals assignments:

| Role | Assignment | Why |
|---|---|---|
| `range` | focus | volleys need one shared convergence point; the double/triple solver is per-target |
| `demo` | focus | the fuse is an anchor; crowd pressure lands on the hardest player |
| `shield` | spread — nearest un-pinned group member, cyclic | body-block value scales with pins |
| `flank` | spread — same dealing as `shield` | wrap/pin geometry per player |
| `utility` | focus by default; group rules apply (07 §group rules) | builder routes terminate in lanes |

- State: `MobState.assignee: Uuid | null` (null = acting on the focus) and
  `SquadState.assignments: Map<Uuid, Uuid>`; redealt on every rescore and on
  any assignee/focus death or quit.
- **`splitMinSquad` (default 4):** squads smaller than this never spread —
  everyone stays on the focus. A 2-mob squad split across two players is two
  boring chases, not a set play; small squads concentrate.
- Spread dealing prefers players not already pinned by *another* squad (two
  squads body-blocking the same player is crowd-kill, the boring shape) —
  best-effort only: if all are taken, spread anyway. Unfair is the goal; no
  fairness knob exists (R3).

## Split policy

Two mechanisms, in order:

1. **Emergent split (primary, free):** group diameter > `cohesionRadius` →
   mob-side proximity detection forms separate squads naturally. Nothing to
   build; 04 detection unchanged.
2. **Engagement-map split (residual):** one squad, group inside cohesion,
   squad ≥ `splitMinSquad`: melee roles pin different players (table above);
   `range`/`demo` stay converged on the focus.

Squads never chase a split: a pinned player who stays > 24 blocks from the
squad centroid for 40t has their pin released at the next rescore — no
cross-map pursuit.

## Scoring: GroupBonus (cached on SquadState, like TerrainBonus)

Recomputed at clustering, rescore, and tag events — same caching law:

```
+ pincer           +2   strat finishes in anvil/wrap/seal AND group ≥ 2 AND
                        the squad can pin ≥2 (multi-pin geometry beats single-pin)
+ crossfireValue   +2   ≥2 range members AND group ≥ 2: one volley set
                        converges on the focus, another lanes the spread
+ splitValue       +2   map pins ≥2 AND the strat has flank/shield steps to spend them
− boxCoverageGap   −2   enderman box/fuse finisher AND group ≥ 2 AND the squad
                        cannot cover the group while the focus is boxed: the
                        mine-out + team-rotation counter IS the boring-death
                        shape (north star filters it statistically via 13;
                        this term steers away before that)
```

- The existing `crowd` terrain term (02) stays — it rewards panic-bait value;
  GroupBonus rewards *shaped* group play. They coexist.
- Focus *choice* is not scored per strat: the geometry anchor is orthogonal
  to strat choice; threat ranking happens once per rescore.

## Adaptation (extends 10)

- Tags stay per-player — `PlayerState.tags` unchanged; the group is an
  aggregation *view*, never a new tag store.
- **Group aggregation** in `bonus.ts`: majority-ranged group → crossfire
  value up; shield-front + apple-back (`shieldTag` and `gappleTag` on
  *different* players) → line-clear/flank preference (punch the wall, punish
  the heal line); any group `gappleTag` → sustained-pressure doctrine (no
  disengage choreography anywhere in the squad).
- **Dirty-marking:** *any* group member's tag event marks the squad (rate
  limit unchanged — the group is one fight; a per-player rate limit would let
  a flanking healer fly under the radar).
- **Sensing:** focus LOS poll unchanged (10t; the dissolve rule keys on the
  focus). Each engagement-map pin gets its own 20t LOS poll for spread-role
  break checks (budget: 08).

## Group rules: boxing, funnels, anti-camp (extends 07/15)

- `StructureProbe` anchors to the focus's stand point (unchanged — probes are
  per stand point; a pinned player gets their own probe only if a step asks).
- **Box the focus only under coverage:** a box buys *time* — spectacle only
  while the squad holds the rest of the group. `boxCoverageGap` scores this;
  a squad that cannot cover rescores toward lane/funnel strats instead.
- **Split-box** (new enderman pattern, 07): wall off the seam between the
  focus and their nearest ally — divide the group into duels the squad fights
  in its preferred order. Plausibility rules unchanged (whitelist ∩ reach,
  rate limits, gaze deterrence); the seam wall is just another wall plan.
- **Funnels / the anti-camp ladder apply per assigned player;** the group
  centroid is the fallback funnel point when no single player's terrain
  offers a lane.

## Death, respawn, refocus

- Focus death is **not** a dissolve: the squad refocuses on the nearest live
  group player and rescores (04 DISSOLVE updated — dissolve only when the
  group is empty or LOS is lost on everyone).
- Assignee death → pin released; redealt at next rescore. No respawn pursuit:
  squads re-detect through normal cohesion/scans — nothing in this pack ever
  pathfinds toward spawn points, spawn chunks, or bed positions (not a
  fairness knob; there is simply no code that would take them there).
- Telemetry: new `playerDown` event (13); boring-death math unchanged —
  decay stays per-strat, per-event.

## Performance (extends 08)

| New work | Frequency | Budget |
|---|---|---|
| Group clustering | every rescan (40t) | O(P²) @ P ≤ 20 — ≤0.05ms |
| Engagement-map deal | commit + rescore | O(members × group) — ≤0.05ms |
| Assignee LOS polls | every 20t per pin | ≤0.05ms per squad |

The players pass (held-item sampling, velocity) is already O(P) per tick
(10, VERIFY #12 measured @ 4 players) — unchanged.

## Config additions

- `groupRadius: number` — default 20.0 (blocks; engagement clustering).
- `splitMinSquad: number` — default 4 (squads smaller never spread pins).
- Tier presets unchanged: tiers scale squad *power* (02); group logic is
  size-agnostic by design.

## VERIFY additions (M0)

- **#17**: two clients 10 blocks apart engage one squad → the focus holds the
  geometry (orbit/fuse anchor) while ≥1 flanker pins the second player; kill
  the pinned player → pin released, redealt at next rescore without a rescan;
  kill the focus → squad refocuses on the survivor and does not dissolve.
- **#18** (regression): solo player, group of one — behavior identical to the
  pre-19 specs (singleton group, everyone on focus, no GroupBonus terms).

## Tests (extends 08 / `tests/`)

`tests/engagement.md`: clustering (chains, singletons, death fallout), deal
determinism (role table, `splitMinSquad` gate, tie-breaks), release rules,
GroupBonus math, refocus transitions.