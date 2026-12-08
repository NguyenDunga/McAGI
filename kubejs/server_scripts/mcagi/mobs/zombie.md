# zombie.ts — Shield behavior

Roles: `['shield', 'any']`. The body-blocker and creeper launcher.

## Helpers

- `laneBlock(player, ally)` — computes the point on the segment
  player→ally and returns an L4 velocity target to slide into that shot line.
  Slide speed capped at `maxNudgeSpeed`.
- `interceptArrow()` — rare quirk: when an L2 arrow is in flight across the
  zombie's lane (computed in TS from the arrow summon log), a 0.5-block lateral
  shift eats it — arrows hit mobs, vanilla.
- Facing guarantee — on L1 command the vanilla swing does the damage; the
  module only ensures facing (L3 toward the player's velocity vector) so hits
  land with style.
- `launch(creeper, targetPos, fuseTicks)` — zombie-as-launcher: melee-strikes
  the primed creeper; motion-at-impact via L4 `flingCreeper` reads as vanilla
  knockback. Times its approach so the explosion's blast knockback **boosts**
  it back into the fight.

## Baby variant profile — Raider

`roles: ['flank','shield','any']`. Same file, separate profile (no imports of
other mob files). Exploits existing baby stats only (fast, small hitbox — never
modified):

- `harass(player)` — L1 lock + sprint-in with jump-on-demand parkour; darts
  into melee, lets one swing land, backs off the counter-swing window. A screen
  that burns player attention/cooldowns.
- **Gap routing** — hitbox 0.3×0.975 fits 1-block-wide *and* 1-block-tall
  gaps (`gapSqueeze`, movement kit): choreography routes babies through
  1-block gaps adults can't pass, and 0.45 speed gives the pack's longest
  `longJump` reach.
- `decoy()` — jittery orbit (ghosting weaves it *through* ally slots) — a
  moving dodge-target that frees ranged allies' shots.
- `ride(spiders)` — mounts an available squad spider as a vanilla spider
  jockey (pending VERIFY #7). Never spawns or converts — activates only on
  naturally occurring babies.