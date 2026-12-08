# creeper.ts — Demo behavior

Roles: `['demo']`. Inert ammunition — the one mob with **zero movement API**.

## Helpers

- `prime(fuseTicks)` — L5 fuse write.
- `charge()` — L5 `setCharged`; tier ≥4 gate only.

## Laws

- **Inert ammunition:** never walks, jumps, or flings itself — stationary from
  prime → explode (hiss + flash freeze kept 100% vanilla). Flinging is a
  *launcher mob's* job (zombie `launch` / skeleton `arrowLaunch`) via strike +
  motion-at-impact.
- Never self-detonates except the cornered fallback in the `creeper` solo strat
  (allowed only when nothing better is executable — keeps the spectacle promise
  *when possible*).

## Quirk

- `hesitation` — at tier ≤2, 20% chance the squad re-plans a pending fling
  before the launcher strikes; makes low tiers feel learnable without any
  fairness code.