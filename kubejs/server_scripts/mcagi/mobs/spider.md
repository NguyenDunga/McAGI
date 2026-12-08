# spider.ts — Flanker/Wrapper behavior

Roles: `['flank']`. Builds surround geometry around the player by exploiting —
never fighting — the vanilla gaze-freeze.

## Helpers

- `gazeLurk()` — **no-op by design**: the vanilla spider already freezes when
  watched; the module only avoids fighting that (never L4-pushes while watched;
  watched-state checked via player-rotation dot product vs spider direction).
- `orbitSlot(n, total)` — assigns the angular slot in wrap geometry; L4
  tangential velocity holds the slot at r=2. Ghosting lets spiders weave
  through ally slots.
- `wallClimb()` — vanilla climb used as-is; the module validates
  perch/face candidates within 8 blocks before committing an L1 re-lock.

## Squad role

In mixed strats, spiders take wrap/orbit slots on the flanks the core strat
doesn't cover; on adjacency, the vanilla leap does the damage. The
`spider_any` wrap-layer addon reacts to squad state from this module (not a
separate registry strat).