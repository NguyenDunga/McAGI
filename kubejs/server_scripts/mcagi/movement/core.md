# core.ts — Raw-write base & controllers core

The only file in `movement/` that touches `primitives/motion.ts` writes. Every
other catalog file composes intents into one core write per tick.

## Responsibilities

- `applyMotion(mob, v, tier)` — the single funnel to L4 `setMotion`: applies
  `ClampTier` (cosmetic 0.15 / burst 2× / tech exemption via `busy`), records
  the write in `MobState.techCd`-adjacent trace, enforces **one write per mob
  per tick**.
- `applyJump(mob, power?)` — L4 `jump` with default `config.jumpPower`.
- **Drag/gravity compensation** — shared solver helpers: horizontal targets
  divided by average drag, `v_y` pre-compensated for `g`; constants from the
  typings dump, fitted once (M0 telemetry).
- **Drift-cancel (ghosting)** — subtracts teammate-push position deltas from
  the intended velocity before the write, so squads hold formation geometry
  exactly (interop disable if exposed, else cancel; 03 shared contract).
- **Write timing** — writes happen in the mob's brain phase (ServerTickEvent
  post); ordering vs goal selectors per `pathpolicy.ts` (VERIFY #8).
- **Trace** — one line per write in verbose dump mode: intent, computed
  velocity, clamp tier applied.