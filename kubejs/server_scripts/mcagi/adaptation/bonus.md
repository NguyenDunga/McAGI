# bonus.ts — PlayerBonus scoring

The planner's adaptation input: turns live tags + world probes into the
`PlayerBonus` cached on `SquadState`, consumed by brain scoring beside
`TerrainBonus`.

## Terms

```
+ peekLane       +2   cover between a ranged member and the player WITH open
                      sky above — the duel geometry (rangedTag)
+ duelWindow     +2   rangedTag && player's arrow reload gap observable
+ shieldPunish   +2   shieldTag && composition can reach the rear arc
+ sealValue      +2   builderTag && enclosed → enderman finishes the tomb
− arrowFarmRisk  −3   rangedTag && squad offers no cover/peek option — mobs
                      feeding a free bow duel = boring death (north star)
```

`peekLane` is the worked example from the design: with `rangedTag` active, a
skeleton strat scores higher with **open sky but LOS blocked** — sky for the
volley, cover for the reload.

## Rules

- Recomputed **only** at tag events and rescore — cached on the squad, never
  computed mid-step (same contract as `TerrainBonus`).
- Reads tag state via `tags.ts` helpers and existing terrain probes
  (`coverInLane`, `openSky`, `enclosed`) — no new probe types.
- Pure math over cached inputs — vitest-locked like the rest of scoring.