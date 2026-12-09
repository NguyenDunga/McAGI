# buildrun.md — Enderman build runtime (M4)

The one place a strat touches an in-progress build: combines the
`buildledger` with 07 deterrence into a single per-phase call.

- `buildPhase(ops, enderman, target, tick)` — observed (crosshair dot > 0.95
  @ ≤16) ⇒ `"suspended"` (zero placement ops, count accrues); else releases
  at most one due cell via `ops.place` ⇒ `"placed"`; nothing due ⇒ `"idle"`;
  ledger complete ⇒ `"done"`.
- `teardown(ops, uid)` — `ops.clear` over the exact reverse of the placement
  ledger (the M4 gate's clean-reverse law; onExit-only path).
- `suspendBroken(uid)` re-exported for strat `isBroken` (suspension >5s).

Strats never call `takeDue`/`ops.place` directly — the rate limit, the
deterrence gate, and the ledger stay in one reviewable place.