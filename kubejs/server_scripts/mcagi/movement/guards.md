# guards.ts — Self-preservation probes

Terrain suicide guards for VANILLA/STEERED mobs. Design law: **guards prevent
*dumb* deaths (terrain), never *spectacle* deaths (combat).**

## Probes (next 2 blocks along current heading)

| Hazard | Action |
|---|---|
| lava / fire / cactus directly ahead | lateral steer around, or stop and re-face — never walk in |
| drop >3 ahead | jump-across if vaultable (hand off to `parkour.vault`), else stop at the lip |
| fluid surface (water) | route around unless the strat's terrain bonus wants it |

## Rules

- **Damage is not guarded.** Blast knockback, melee counters, projectile chip:
  the mob eats it and the squad keeps pressure. Unfair is the goal.
- **Hazard herding is exempt.** When scoring has committed a `lavaNear`/
  `ledgeNear` strat, the guard yields to steer-toward-hazard choreography —
  the terrain kill *is* the play.
- MANUAL-policy mobs skip guards entirely — choreography owns its own risk
  (blast-boost zombies stand in the blast on purpose).
- Shares the probe budget with `parkour.ts` (one probe pass per mob per
  phase; ≤40 probes per full scan).
- Guards run only in the brain phase for mobs whose `PathPolicy` is
  `vanilla`/`steered` (read via `pathpolicy.ts`).