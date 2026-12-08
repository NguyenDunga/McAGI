# locomotion.ts — Ground locomotion callers

Straight-line and directed movement intents. All compose into one `core.ts`
write; none touch entity APIs directly.

## Callers

| Function | Behavior | Users |
|---|---|---|
| `chargeAt(mob, point, opts?)` | direct approach; `opts.arc = {center, r}` blends a tangential component so the mob orbits the point while closing (denies doorway camping) | zombie solo pressure, baby raid, re-acquisition |
| `retreat(mob, from, ticks)` | back away at half speed, facing target (kiting look); facing via L3 | low-tier reposition |
| `backpedal(mob, from, power)` | one-shot impulse away, burst tier | skeleton at <7 blocks, zombie peel |
| `laneSlide(mob, from, to, t)` | slide to point `t` on segment `from→to` (`t` auto-clamped to [0,1]); MANUAL policy | zombie `laneBlock` body-block, `interceptArrow` |
| `dartIn(mob, target)` / `dartOut(mob, target)` | burst-to-melee then burst-out-of-counter-swing-window, small random lateral jitter per dart; burst tier | baby raider `harass`/`decoy` |

## Rules

- Cosmetic tier by default; `backpedal`/`dart*` are burst tier (≤2× cap) so
  MANUAL mobs keep up with sprinting players.
- Terrain hazards along the path are the caller's problem only in MANUAL;
  VANILLA/STEERED paths run `guards.ts` probes (09).