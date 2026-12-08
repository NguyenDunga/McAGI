# pathpolicy.ts — Path policies & goal suppression

Who drives a mob's movement, decided and enforced here (design: 09 "Vanilla
pathfinding — the competition problem"). The file that keeps vanilla goal
selectors from bulldozing choreography.

## Policies

| Policy | Driver | Use |
|---|---|---|
| `vanilla` | goal selectors + vanilla navigation; catalog idle | free-form approach, re-acquisition, baby chase |
| `steered` | vanilla heading + catalog lateral blend per tick | arc approaches, funnel steering, hazard herding |
| `manual` | catalog only; movement goals suppressed | all geometric work (lane, orbit, slots, darts, parkour) |

Declared per strat step; per-mob defaults for free-form phases (09 table).
Mixed policies across squad members in the same tick are normal.

## Suppression (MANUAL), in priority order

1. **Goal-selector surgery** — at squad lock, disable movement goals
   (MoveTo/LeapAtTarget/Float equivalents) via `Java.loadClass` interop on
   `goalSelector`; attack goals stay (L1 needs vanilla swings/leaps). Restore
   on squad dissolve/death. Proof: VERIFY #9.
2. **Post-write override (fallback)** — brain's post-tick phase writes the
   intended velocity *after* goals compute, so our write is what physics
   integrates that tick. STEERED blends on the same mechanism. Proof:
   VERIFY #8 (write order).
3. **Never `NoAI`** — kills attacks and aggro with the movement. Banned.

## API

- `setPolicy(mob, policy)` / `restorePolicy(mob)` — lock/dissolve transitions.
- `goalVelocity(mob)` — for STEERED: read the goal's computed heading to blend
  laterally on top.
- Fallback detection: if surgery is unavailable at lock, the policy layer
  records it once (per mob type) and uses override for the session.