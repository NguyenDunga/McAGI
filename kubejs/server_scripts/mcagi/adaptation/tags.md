# tags.ts — Decaying tag store

Owns the tag clocks on `PlayerState.tags`. Tags are **facts with expiry** —
a player who dropped the bow 10s ago is no longer a ranged threat.

## API

- `applyTag(player, tag)` — set/refresh `decayTicks` to the tag's config knob
  (`rangedDecay` 200 · `meleeDecay` 120 · `shieldDecay` 60 · `builderDecay`
  160 · `pearlDecay` 100 · `gappleDecay` 300); emits nothing — `duel.ts`
  decides reactions.
- `tickTags(players)` — decrement all live tags each tick (single pass over the
  `players` map, rides the existing per-tick players processing).
- `has(player, tag)` / `activeTags(player)` — read helpers for `bonus.ts` and
  quirk checks; allocation-free in hot paths.

## Rules

- Refresh-on-re-observe: repeated actions extend, never stack.
- Decay is pure clock math over `config` values — unit-tested without a game.
- `builderTag` counts placements in a sliding window (≥3 within 40t) before
  firing — single placements (door clicks) don't tag.