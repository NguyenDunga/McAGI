# brain.ts

The squad brain: detection → roles → scoring → commit loop. A per-squad state
machine that commits to ONE strat, executes it, and on any failure regroups →
rescores → picks next-best. The loop runs until the squad is dead. No
recruiting: composition only shrinks mid-fight.

## Squad detection (every `rescanInterval`)

For each unaffiliated hostile mob (uid order), join the nearest existing squad
whose leader is within `cohesionRadius` if under `squadCap`; else found a new
squad if within 24 of a player and under HARD_CAP; beyond cap → stays
unaffiliated (acts vanilla — cheap).

LOS poll: every 10 ticks per squad, raycast eye-line to the target; all members
false → dissolve. Engagement clustering (19) runs in the same pass: players
single-linkage-clustered within `groupRadius` → `PlayerState.group`.

## Role assignment

Strat `required` is an ordered role list; members claim by type preference
(zombie→shield, baby zombie→flank/raider, skeleton→range, creeper→demo,
spider→flank, enderman→utility), nearest-first. Missing optional slot → step
skipped; missing required member → strat not a candidate. The engagement map
(19) then deals _which player_ each member presses: range/demo → focus;
shield/flank → spread across the group when the squad ≥ `splitMinSquad`;
pins release on assignee death/outrange.

## Style scoring

`baseWeight + terrain bonuses (lavaNear +3, ledgeNear +2, coverInLane +2,
openSky +1, enclosed +2, crowd +1×min(crowd,3)) + sync +2 + spectacle +2

- group terms (GroupBonus, 19: pincer/crossfireValue/splitValue +2,
  boxCoverageGap −2) − whiff (airborne/in-water −3, long-cooldown members −2 each)`.
Deterministic tie-break: highest registry index. M5 telemetry decays `baseWeight`
  of strats producing boring deaths.

## Reactive re-scoring (`design/10-adaptation.md`)

Player-action tag events (bow fired, shield up, blocks placed, pearl thrown)
mark the squad dirty → `rescoreCd = 0` → immediate re-score on the leader's
next brain phase. Rate-limited to one reactive re-score per
`config.reactiveRescoreCd` (20t) per squad. Scoring gains a cached `PlayerBonus`
(peekLane/duelWindow/shieldPunish/sealValue − arrowFarmRisk) beside
`TerrainBonus`.

## Loop (leader's brain phase)

`regroup → scoring → commit(argmax) → executing` per step; step timeout
(`60 × cooldownMult`) or `isBroken()` → break → regroup. Squad empty, engagement
group empty, or all-LOS lost → dissolve; focus death with the group alive →
refocus + rescore (19).
