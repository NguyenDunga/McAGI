# tick.test.md — `tests/tick.test.ts`

**Tests:** `tick.ts` with injected `TickDeps` spies + harness state. No game
imports; explicit tick counter, no wall clock.

## Cases

**Phase distribution** — 40 mobs registered; run 8 ticks; each mob's
brain-eligible work fired on exactly `tick % 4 == uid % 4` ticks (2 hits per
mob per 8 ticks); never on an off-phase tick.

**Leader-phase rule** — squad executes only when **its leader** is in-phase,
regardless of member phases; leader transfer shifts the squad's active phase
group.

**Reaction gate** — with `reactionTicks = 12`, L1 sweep touches a mob at most
once per 12 ticks; `reactionTicks = 1` ⇒ every tick.

**Rescan clock** — `rescan()` invoked exactly every `rescanInterval` ticks
(40 default), never between.

**Rescore clock** — `rescoreCd` decremented only in the leader's phase; hits 0
⇒ exactly one SCORING pass on a subsequent leader-phase tick; never fires
mid-phase-group.

**Busy TTL (14)** — `busy=true` with `busySinceTick` older than 200t is
cleared by the L1 sweep; fresh busy untouched.

**Tech cooldown decay (M2)** — `techCd` values tick down exactly once per
`runTick` in the same sweep (never negative); the decay runs even when
`enabled=false` (fail-open). Cooldowns are state, never primitive-owned
(design/11 shared contract).

**Isolation** — `runTick` mutates nothing outside `state` + deps spies.
