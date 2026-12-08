# fuse.ts — L5: Fuse control

Remote priming and charging of creepers. The detonation lever.

## Exports

- `prime(creeper, ticks)` — fuse field write (exact field name from ProbeJS
  typings, confirmed once in-game via VERIFY #3). Priming is the trigger event
  for launcher-side fling solves — the solver uses the *remaining* fuse.
- `charge(creeper)` — `setCharged(true)`; gated to tier ≥4 only. Charged =
  bigger blast radius = bigger spectacle.

## Laws (inert ammunition)

- A primed creeper is **100% vanilla-stationary** before, during, and after the
  fuse — hiss + flash freeze kept in full. Any creeper motion is applied by
  *another mob's* strike + motion-at-impact (L4 `flingCreeper`), reading as
  vanilla knockback.
- The freeze doubles as a **strat anchor**: primed fuses are paired with L1
  attackers holding the player beside them.
- **Blast boost:** explosion knockback on mobs is vanilla, so any detonation
  doubles as a vertical boost pad for allies (time a jump into a friendly
  blast for height repositioning). No charged requirement — any blast works.
- `mobGriefing` is respected automatically; griefing-off servers lose
  line-clear/trapdoor value and strats rescore around it via terrain bonuses.