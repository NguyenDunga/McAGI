# scoring — Style Scoring Suite

Covers the scoring function (04) + `PlayerBonus` merge (10) + effective weights
(13). Pure math over mock `TerrainBonus`/`PlayerBonus`/squad states.

## Cases

**Terrain terms** — each bonus independently flips the expected ranking:
- `lavaNear` +3 promotes trapdoor/shockwave strats over plain pressure.
- `ledgeNear` +2, `coverInLane` +2, `openSky` +1, `enclosed` +2.
- `crowd` scales +1×min(crowd,3) — 0, 1, 3, 7 players.
- `sync` +2 requires ≥2 members able to act within one 20t window (mock cooldowns).
- `spectacle` +2 for set-play finishers; non-finisher strats never get it.

**Whiff penalties**
- Target airborne / in water: −3 suppresses set-play strats below solo pressure.
- Each long-cooldown member: −2; multiple members stack.

**PlayerBonus (10)**
- peekLane / duelWindow / shieldPunish / sealValue each +2 under their tag
  conditions; `arrowFarmRisk` −3 when rangedTag active and no cover/peek option.
- Worked example from 10: rangedTag + open sky + LOS blocked → skeleton strat
  outscores the same strat without peekLane geometry.

**Determinism & weights**
- Equal scores → highest registry index wins (stable across runs, no RNG).
- Effective weight: 0.95^streak with 0.40 floor; streak reset on any non-boring
  `stratEnd`; floor still wins when it is the only candidate.
- Tie-break stability with both bonus caches populated (terrain + player).
