# movement — Catalog Mock-World Suite

Covers the movement catalog controllers (09) against the mock world (harness):
convergence, arrival, feasibility, and the stuck-break state machine.

## Cases

**Orbital / positional**
- `strafeOrbit`: radius converges to target within tolerance; omega sign flips
  direction without teleport.
- `holdSlot`: arrival at assigned wrap slot (r=2) from arbitrary start; two
  spiders assigned opposite slots never cross-path conflict (ghosting).
- `keepRange`: skeleton holds the 10–14 band; `backpedal` fires only below 7.
- `laneSlide`: arrival timing on segment t; t auto-clamp at both ends.

**Parkour feasibility (synthetic terrain profiles)**
- Profiles: 1-block wall, staircase, 3-block drop, 2-high corridor, 1-block
  gap (baby squeeze). Each kit entry (`vault`, `stairHop`, `scramble`,
  `dropControl`, `squeezeCheck`) produces a trajectory that clears — or the
  caller receives a failure report. **Never a silent grind.**
- `blastBoost`: jump-inside-fuse window ≤2t converts blast into usable height
  (modeled knockback impulse + jump composition).

**Guards & policies**
- Suicide probes: lava/fire/cactus ahead → steer/stop (VANILLA/STEERED only);
  drop >3 → jump-across if vaultable else stop at lip.
- Hazard-herding exemption: when the committed strat carries a lavaNear/
  ledgeNear flag, the guard yields (terrain kill is the play).
- `stuckBreak` FSM: intent/displacement divergence → jump → replan → report,
  exactly once each (no repeated jump spam).
- Caps: cosmetic ≤0.15, burst ≤2×, tech exemptions (fling 1.2) — clamp tier
  asserted per write in the trace mock.
