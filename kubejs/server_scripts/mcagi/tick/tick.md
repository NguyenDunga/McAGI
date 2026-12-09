# tick.ts

The phase-stagger scheduler. Keeps per-tick cost bounded by never running all
mobs' work in a single tick.

## Mechanism

Every registered mob carries `phase = uid % 4`. On ServerTickEvent (post), only
phase `tick % 4` runs that tick.

- **L1 pass** — runs _every_ tick for all mobs of executing squads whose
  reaction-latency gate allows (tier-scaled `reactionTicks`).
- **Brain pass** — phase group only: per-squad step execution for squads whose
  _leader_ is in the current phase.
- **Rescore clock** — per-squad `rescoreCd` decremented in the leader's phase;
  on zero → SCORING pass. All heavy work (terrain scans, scoring) happens here,
  never in the per-tick path.

## Budgets (from 08-perf-testing.md)

≤0.1ms L1 pass @ 40 mobs · ≤0.3ms brain pass per phase @ 10 squads ·
squad rescan (every 40t) selector-only ≤0.2ms. Group clustering + map deal
ride the rescan: ≤0.15ms @ P=10 (19); assignee LOS polls (20t per pin)
≤0.05ms per squad. No chunk-heavy loops, no
per-tick entity iteration outside the single `state.mobs` pass.
