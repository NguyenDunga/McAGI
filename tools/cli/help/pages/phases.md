# Phases & stagger

Two clocks shape the brain.

**Scheduling stagger** — squads are sharded by `leader uid % 4`: only one
phase group's work runs per tick. Nothing sleeps; the load is spread.

**Squad lifecycle** — every squad is in one of two phases:

- `scoring` — the leader evaluates candidates, rate-limited by
  `rescoreInterval` and shortened by `rescoreCd` when something changed
- `executing` — the committed strat's steps run; `stepTick` counts the
  current step's ticks

A step that breaks (target lost, member dead, timeout) sends the squad
back to `scoring` after a regroup beat — the loop is permanent until the
squad dies.

## In the dump

    squad#0 … phase=executing strat=zombie_zombie step=0/1 stepTick=25 rescoreCd=0

`rescoreCd=0` means "may re-score next pass". A dirty-mark (the player did
something new — shield up, pearl thrown) zeroes it for an immediate
re-plan, rate-limited so a jittery player can't thrash the brain.