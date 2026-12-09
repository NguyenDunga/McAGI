# skeleton.ts — Range/Anchor behavior

Roles: `['range']`. The artillery unit; every skeleton double-volleys as a
general capability (not a strat feature).

## Helpers

- `keepRange(dist)` — orbit-strafe at target radius; `backpedal()` impulse when
  the player closes inside ~7.
- `takeHeight()` — prefers a y+2 edge; path helper finds the nearest step
  (jump-on-demand parkour included).
- `aimShot(player, offsetDeg)` — L3 rotate-merge with human error (~±1.5° at
  tiers 1–2, 0° at 4–5), then L2 on the next pass. All ballistic math lives in
  `primitives/arrow.ts`.
- `crossfire(partner)` — stagger offset ticks for volley sync with a second
  skeleton (feeds the brain's sync bonus).
- `doubleVolley(target)` — the standard attack pattern, fired as a **burst**:
  two arrows to one predicted point, **one at a time per draw cycle** (low arc
  then high), arrivals one i-frame window apart (each lands as the previous
  damage registers — chip damage back-to-back) and beat 2 aimed through
  beat 1's expected knockback. Never a simultaneous salvo (non-vanilla).
- `tripleVolley(target)` — only when the continuous tracking window ≥
  `config.predictWindow`; adds the post-dodge arrow as the burst's third beat.
  Otherwise falls back to double — never fires blind.
- `arrowLaunch(creeper, targetPos, fuseTicks)` — skeleton-as-launcher: arrow
  strike on a primed creeper + motion-at-impact (L4 `flingCreeper`) arcs it —
  the airburst family.

## Duel quirk (`design/10-adaptation.md`)

- `peek(point)` — when the player carries `rangedTag`: strafe out from behind
  cover → volley → snap back inside the player's arrow reload gap
  (`config.peekWindow`); movement via `orbit.ts` `peek` caller.
- Holds fire while `shieldTag` is active (arrows get eaten); prefers
  `peekLane` geometry — open sky for the volley, cover for the reload.