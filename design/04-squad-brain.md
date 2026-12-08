# 04 — Squad Brain

The brain is a per-squad state machine. A squad commits to ONE strat and executes
it; any failure triggers regroup → rescore → next-best pick; the loop runs until
the squad is dead. No recruiting: composition only shrinks mid-fight.

```
            ┌────────────── regroup ──────────────┐
            ▼                                     │
        [SCORING] ──pick argmax──▶ [EXECUTING strat s]
            ▲                            │
            │         strat broken OR    │
            └─────── squad empty ◀───────┘
                (empty → dissolve squad; mobs re-enter detection later)
```

## States

- **SCORING** — enumerate strats whose `required` composition ⊆ current members;
  score each (below); commit to argmax; assign roles per the strat's `required`
  list and deal the engagement map (19); `state = 'executing'`, `step = 0`.
- **EXECUTING** — on the leader's brain phase (01-*.md), run
  `STRATS[squad.strat].steps[squad.step]`. Steps advance on completion signal or
  timeout (`stepTimeout = 60 × cooldownMult` ticks → counts as break; strats must
  never deadlock). Any step's `isBroken()` → BREAK.
- **BREAK** — `state = 'regroup'`; surviving members keep squads; next pass
  rescores (possibly a different strat now that composition changed).
- **DISSOLVE** — squad empty, every player in the engagement group dead/left,
  or all members lost LOS of the focus (vanilla rules: squad forgets only when
  *every* member loses sight) → clear squad ids; mobs act vanilla until
  re-engaged. Focus death with group members alive is **not** a dissolve:
  refocus on the nearest live group player and rescore (19).

Leader death: leadership passes to lowest-uid survivor (invariant, 02-*.md).

## Squad detection (every `rescanInterval` ticks)

For each unaffiliated hostile mob (uid order), find the nearest existing squad
whose leader is within `cohesionRadius`:

```ts
for (const mob of unaffiliated()) {
  const squad = nearestSquadWithin(mob, cfg.cohesionRadius);
  if (squad && squad.members.length < cfg.squadCap) join(squad, mob);
  else if (squads.count < HARD_CAP && nearestPlayerWithin(mob, 24)) squad = newSquad(mob);
  // beyond cap → stays unaffiliated, acts vanilla (cheap + fair)
}
```

LOS poll: every 10 ticks per squad, mark members `lastSeenTarget` via
eye-line block checks (raycast to target's eye position); all-false → dissolve.

Engagement clustering (19) runs in the same rescan pass: live players are
single-linkage-clustered within `config.groupRadius` before detection — group
ids land on `PlayerState.group`.

## Role assignment

Strat `required` is an ordered role list, e.g. `['shield','range','demo']`.
Members claim by type preference (zombie→shield, baby zombie→flank *raider*
profile, skeleton→range, creeper→demo, spider→flank, enderman→utility),
nearest-first among candidates. Missing an
*optional* slot → that step is skipped (graceful degrade); missing a *required*
member before commit → strat is not a candidate at all.

The engagement map (19) then assigns *which player* each member presses:
`range`/`demo` → the focus; `shield`/`flank` → spread across the group when
the squad is ≥ `config.splitMinSquad`; pins release on assignee death or
outrange.

## Style scoring

North star: amazing deaths. Score = static weight + live bonuses − whiff risk:

```
score  = strat.baseWeight                              // registry constant
       + terrain bonuses (from cached TerrainBonus, 02-*.md):
           lavaNear        +3    // trapdoor/shockwave strats love this
           ledgeNear       +2    // knock-off potential (height drop ≥3)
           coverInLane     +2    // line-clear/funnel have work to do
           openSky         +1    // airburst viable
           enclosed        +2    // boxing/funnel in caves
           crowd           +1 × min(crowd,3)   // panic-pump bait value
       + sync              +2    // ≥2 members can act within the same 20t window
       + spectacle         +2    // strat has a set-play finisher (launch, trapdoor,
                                 //   bait_box, volley-killshot, airburst)
       + group             GroupBonus terms (19): pincer +2, crossfireValue +2,
                           splitValue +2, boxCoverageGap −2
       − whiff risk:
           −3              target airborne or in water (set plays whiff)
           −2 × (members on long tech cooldown)
```

- Deterministic tie-break: highest registry index (stable, debuggable).
- **Telemetry → weight decay (M5):** every commit logs
  `{ strat, score, outcome, durationTicks }`; strats whose average outcome is a
  fast vanilla-chase death get `baseWeight` decayed — boring deaths are removed
  statistically, not by rules.

## Loop pseudocode (leader's brain phase)

```ts
function leaderTick(squad: SquadState) {
  switch (squad.state) {
    case 'regroup':  squad.state = 'scoring'; break;
    case 'scoring':  commit(bestScoringStrat(squad)); break;
    case 'executing': {
      const step = STRATS[squad.strat].steps[squad.step];
      if (step.isBroken(squad)) return breakStrat(squad);
      if (step.run(squad)) { squad.step++; squad.stepTimer = 0; }   // done → advance
      else if (++squad.stepTimer > stepTimeout(squad)) return breakStrat(squad);
      break;
    }
  }
}
```

Step functions are plain TS calling primitives (03-*.md) and mob modules
(06-*.md); they return `true` when their completion condition is met.