# fuse.plan.md — L5 fuse (M3 · WP1)

**Specs:** `primitives/fuse.md`, `design/03` L5, `design/18` §2 (API ladder),
VERIFY #3 (3a ✅ / 3b ✅ / 3c untested). **Depends on:** M2 ops seam.
**Blocks:** WP3 (`mobs/creeper.ts`), WP4 (artillery strats).

## Seam extension — the only contract change in M3

`EntityOps` (`primitives/_types.ts`) grows three L5 methods — one seam, no
new injection point:

```ts
prime(mobUid: number, fuseTicks: number): void; // swell API + NBT Fuse (18 §2)
defuse(mobUid: number): void;                   // swell 0 — abortable feint (15 §8)
charge(mobUid: number, on: boolean): void;      // NBT powered — fail-open
```

`NULL_OPS` gains the three no-ops. `main.ts` (when written) implements via
the 18 §2 ladder — no reflection: `setSwellDir(1)` + `Fuse` NBT RMW via
`mergeNbt` (3b-proven) · defuse `setSwellDir(0)` · charge NBT `powered` with
`isPowered()` readback — failed write degrades to vanilla blast, never throws
(14). Detonation awareness = vanilla fuse expiry + `ExplosionKubeEvent`.

## `fuse.ts` — pure L5 surface (zero entity access, folder law)

- `DEFAULT_FUSE = 30` — vanilla expiry; the fallback-ladder fuse.
- `CHARGE_MIN_TIER = 4` — charge gate (fuse.md law).
- `remainingFuse(primeTick, fuseTicks, tick)` — clamped ≥ 0; the launcher-side
  input `solveFling` consumes (03 L5: solver uses the *remaining* fuse).
- `strikeDelay(fuseTicks, flightTicks, margin?)` — choreography-staggered
  strike (18 §2 fallback): strike now so the creeper arrives as the fuse
  expires; **null when flight can't beat the fuse** — never late, never
  fire-blind (L2 doctrine shared).
- `chargeAllowed(tier)` — tiers 1–3 false, 4–5 true.
- Thin ops passthroughs (lockTarget shape): `prime(ops, uid, fuseTicks)`,
  `defuse(ops, uid)`, `charge(ops, uid, tier)` (no-op below the tier gate).

Cooldown law holds: no cd math here — strats gate on `isTechReady(mob,
"prime")` / `consumeTech(..., "prime", ...)`; the base is declared next to
the implementation (design/11). `strikeDelay` feeds `solveFling`'s
`fuseTicks` param at strike time — never the declared fuse.

## Laws carried from fuse.md / 03

- **Inert ammunition:** fuse.ts has no motion helpers, ever. Any creeper
  motion is a launcher's `setMotion(uid, solveFling(...))` (M2 primitive,
  goes live here).
- **VERIFY #3 caveat (strat order, not code):** swell progression is
  AI-gated on player proximity — a primed creeper with no player near
  defuses via vanilla AI. Every M3 strat primes **after** L1 lock + squad
  pressure (anchor law). Arena gate confirms; the pure layer can't fix this
  and shouldn't try.

## Acceptance

- [ ] Seam lands first: `_types.ts` + `NULL_OPS` + harness `spyOps` in one
      change (harness law).
- [ ] ≤120 lines/file, ≤60 lines/function; zero KubeJS imports.
- [ ] `strikeDelay` null-on-unreachable + `DEFAULT_FUSE` regression-locked
      by `fuse.test.ts`.