# state.ts

⭐ The single source of truth. Every mutable value in the pack is declared here
and nowhere else — no other module creates state. Runtime-only plain TS objects;
a server restart clears everything (deliberate: combat AI that resets on restart
is correct, and it removes every persistence bug class).

## Exports

- `mobs: Map<Uuid, MobState>` — uid (phase = `uid % 4`), cached entity ref
  (never re-looked-up in hot paths), variant key (set at join, never mutated),
  squad id (-1 = unaffiliated), role, `techCd` per-tech cooldown map, `busy`
  mid-tech lock, `lastSeenTarget` LOS flag, `assignee` pinned-player ref
  (19; null = acting on the squad focus).
- `squads: Map<number, SquadState>` — leader, members, target (the **focus**,
  19), state machine (`scoring | executing | regroup`), committed strat key,
  step index/timer, rescore cooldown, last score, cached `TerrainBonus`,
  `group: Uuid[]` (engagement-group snapshot, focus first) and `assignments`
  engagement map (mob → pinned player; redealt on rescore, 19).
- `players: Map<Uuid, PlayerState>` — position history → velocity for arrow
  prediction; `group` cluster id (19); **adaptation tags** (`design/10`): `tags: Map<Tag, decayTicks>`
  (`ranged`/`melee`/`shield`/`builder`/`pearl`/`gapple`, decayed per tick,
  refreshed by observed events), `heldItem`, `lastShotTick`.
- `TerrainBonus` — `lavaNear`, `ledgeNear`, `coverInLane`, `openSky`,
  `enclosed`, `crowd`; recomputed only on squad creation and strat commit.
- Telemetry log — every strat commit appends
  `{ strat, score, outcome, durationTicks }` (M5 weight-decay hook).

## Invariants (brain enforces, tests assert)

1. `squad.members ⊆ mobs.keys()` — removal is immediate and triggers break check.
2. Exactly one leader per squad; leader death → lowest-uid survivor.
3. A mob belongs to ≤1 squad.
4. `strat != null` ⇒ `state == 'executing'` with all required members alive.

**M4.5 addition:** `TerrainBonus` carries two cached reads —
`structure: StructureProbe | null` and `reach: ReachEstimate | null`. Their
shapes live in the same-layer sibling `state/reads.ts` (size rule) and are
re-exported from `state.ts` so every consumer keeps importing types from
`state.js`. Null = no claim yet (fail-open); produced by
`terrain/structure.ts` + `terrain/reach.ts` via `scanTerrain`.
