# enderman.ts — Utility/Builder behavior

Roles: `['utility']`. The semi-cheat module — `setBlock` building under strict
vanilla-plausibility rules (full spec: `design/07-enderman-boxing.md`).

## Helpers

- `boxPlan(player, terrain)` — returns the step list for solo boxing; pattern
  selected by terrain scan (`open` → full cage, `wall` → wall-off-exit, `cave`
  → ceiling dome, fluids nearby → skip).
- `routePlan(from, to)` — builder-route steps for squad strats: bridge gaps,
  step-pyramid walls, seal flanking cells — terminating in a skeleton lane or
  creeper prime zone.

## Plausibility rules (enforced here)

- Only blocks from the vanilla pickable whitelist (VERIFY #5) ∩ whitelist
  blocks actually present within 16 of the enderman.
- Reach: each cell within 4 blocks (euclidean) of the enderman at placement
  time, or adjacent to a previously placed cell in the same plan (chains).
- Build order floor-ring → walls → roof; never inside the player's hitbox;
  only add air→whitelist blocks (teardown `clear` limited to the plan's own
  blocks).
- Rate limit ≤1 placement per 4 ticks, each with the vanilla `block.place`
  sound — reads as "building", not god-mode.

## Deterrence

If the player's crosshair vector intersects the enderman (dot > 0.95 within
16), placement steps suspend (vanilla look rule); suspension >5s reports the
strat step as broken.

## Cover assist quirk (`design/10-adaptation.md`)

When `rangedTag` is active and `coverInLane` is false, the enderman may place
**up to 2 whitelist blocks** between shooter and player — a jiggle-peek anchor
for skeleton duels (2 × 4t rate limit = 8t, inside one arrow reload window).
Full plausibility rules apply; whitelist empty nearby → duel proceeds without
assist. Triggered by tag state, not a catalog entry.