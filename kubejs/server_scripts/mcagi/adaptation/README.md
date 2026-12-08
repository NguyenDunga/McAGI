# kubejs/server_scripts/mcagi/adaptation/ — Design Summary

The adaptation layer: how the squad **reads the player and reacts mid-fight**.
Full design: `design/10-adaptation.md`. The loop lives here:
**observe → tag → reactive re-score → reactive choreography.**

## Pipeline

```
main.ts hooks + players pass     ← raw observations (events, held item)
observe.ts                       → TagEvents
tags.ts                          → decaying tag store (PlayerState)
bonus.ts                         → PlayerBonus (cached on SquadState)
duel.ts                          → reactive quirks: peek duels, cover assist,
                                   shield rear-arc, pearl re-centering
```

Dependencies: `adaptation/* → state, config, primitives/*`. brain.ts consumes
`tags` + `bonus`; mob modules own the quirk bodies (duel.ts triggers them —
it never implements choreography itself).

## Files

| File | Owns |
|---|---|
| `_types.ts` | `Tag`, `TagEvent`, `PlayerBonus` types |
| `observe.ts` | event capture + held-item sampling → TagEvents (cost-budgeted) |
| `tags.ts` | tag store: set/refresh/decay clocks on `PlayerState` |
| `bonus.ts` | `PlayerBonus` scoring (peekLane, duelWindow, shieldPunish, sealValue, arrowFarmRisk) |
| `duel.ts` | reactive trigger routing: dirty-marking, rate limit, quirk dispatch |

## Laws

- Tags are **facts with expiry** — never permanent labels; decay is config-driven.
- Reads are observable facts only: held/main hand, events, position — no
  inventory digging beyond that (R1: brain-only, vanilla-plausible).
- Catalog **gains no entries** from adaptation — everything here is
  quirks/reactions (`spider_any` addon pattern), never registry entries.
- `PlayerBonus` is cached at tag events + rescore — never computed mid-step.