# commit-loop — Squad State Machine Suite

Covers `brain.ts` logic: detection, commit, step lifecycle (12-*.md), break /
regroup / dissolve, leader transfer, invariants (02), and the fail-open guard
(14-*.md). Pure logic over mock state via `runPhases()`.

## Cases

**Detection & binding**
- Nearest-squad-within-cohesion join; cap enforcement (squadCap, HARD_CAP);
  over-cap mobs stay unaffiliated.
- Role binding by preference; ties nearest-first; `'any'` claims last; baby
  zombie claims flank (never role `raider` — it doesn't exist, 11).
- Invariant repair: injected member-death rebuilds squads; unrepairable → dissolve.

**Commit & execution**
- Argmax selection; deterministic tie-break by registry index (highest wins).
- Missing *required* role → strat not a candidate; missing *optional* → step's
  sub-beat skipped; all-empty step completes instantly (no deadlock).
- Step advance on `run() === true`; timeout at `60 × cooldownMult × timeoutMult`
  → break; `isBroken` checked **before** `run` each phase.
- `onEnter`/`onExit` exactly-once on advance, break, and dissolve; policies
  restored on every path (spy on `setPolicy`/`restorePolicy` mocks).

**Break / regroup / dissolve**
- Break → regroup → rescore may pick a *different* strat post-composition-change.
- Leader death mid-step → lowest-uid survivor takes over; current step's restore
  paths still run.
- All-LOS-false → dissolve; target quit → dissolve.

**Failure injection (14)**
- `run()` throws → guard catches, strat breaks, `onExit` restore ran, error
  logged once per rate-limit window (assert log count over 3 phases).
- Stale `busy` (200t TTL) force-cleared by L1 pass.
- `enabled=false` sweep: all policies restored, all busy cleared, squads dissolved.
