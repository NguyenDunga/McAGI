# Squad

A **squad** is a group of affiliated mobs (≤ `squadCap`, default 6) sharing
one target and one committed strat. Formed by proximity: unaffiliated mobs
within the cohesion radius (20 blocks) of a squad join it. Squads never
recruit past the cap and never merge — membership only shrinks (deaths).

Every squad has a **leader** (lowest uid) whose brain does the scoring.
Remove the leader and the squad re-elects — the loop continues.

Members hold one of five **roles**: `shield` (melee pressure), `range`
(bow fire), `demo` (creeper explosives), `flank` (spiders/surround),
`utility` (enderman blocks). Species suggests a preferred role; the brain
binds roles before scoring, and a strat commits only when the squad's role
multiset covers what it requires.

## Reading a dump line

    squad#0 leader=uid46 members=6 phase=executing strat=zombie_zombie step=0/1 stepTick=25 rescoreCd=0 score=20

- `leader=uid46` — entity id of the mob doing the scoring
- `members=6` — squad size (cap enforced at formation)
- `phase` — `scoring` (choosing) or `executing` (running a strat)
- `strat` — committed set play (`null` while scoring)
- `step=0/1` — current step index / total steps
- `stepTick=25` — ticks spent in the current step
- `score=20` — winning strat's score at commit time

Try: `mcagi spawn zombie 6`, then `/mcagi dump`.