# reclaim.md — enderman block pickup & reclamation (M4.5 WP3)

Spec of `reclaim.ts` (design/15 §4; extends design/07 placement plausibility
to the vanilla fact endermen *carry blocks*). Suite: `reclaim.test.md`.

## Contract

- `canPickup(from, cell, block, whitelist)` — the ONLY two gates: block id
  on the whitelist (VERIFY #5 set — what vanilla endermen pick up on their
  own) ∧ ≤ `PICKUP_REACH` (4) euclidean. Unknown/stone-tier ids are
  untouchable: obsidian floors, iron doors, treasure chests stay safe.
- `take(uid, cell, block, tick)` — held-ledger write. Fails when the
  enderman already carries a block (ONE at a time — vanilla truth) or
  inside the `PICKUP_RATE_TICKS` (4) window (rate law mirrors placement).
  The caller emits `ops.clear(cell)` for exactly this tick's accepted
  pickup — a pickup IS setBlock(air) under 07 plausibility (R5 covers
  removal-by-enderman because removal *is* vanilla pickup behavior).
- `heldOf/dropHeld` — deterrence (player crosshair on the enderman ⇒ drop
  where it stands, 15 §4) and plan-end release; `dropHeld` returns the
  block so the caller places it back (never erased, never dumped in the
  player's face).
- `reclaimPlan(from, wallCells, port)` — siege role (15 §4): systematic
  strip of wall faces, nearest-first (deterministic sort), whitelist-
  filtered through the injected `BuildPort`, capped at `RECLAIM_CAP` (8 —
  siege tempo, bounded dismantling). Stolen cells feed the enderman's own
  plan (tomb from its own wall); no plan use ⇒ vanilla drop at the edge.
- Module state (held + lastTaken maps), `resetReclaim()` test hook —
  buildledger precedent.

## Out of scope (by design)

- Strats don't call this yet beyond the seam: reclamation activates with
  `builderTag` (adaptation, M5) — the block-chess duel is a plan doc away.
- `getCarriedBlock`/`setCarriedBlock` native carry (18 §: public in 1.21.1)
  is the live interop upgrade path; the ledger is the headless truth today.