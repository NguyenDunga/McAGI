# fuse.test.md — `primitives/fuse.test.ts` (M3 · WP1)

Spec: `fuse.md` + `fuse.plan.md`. Pure; harness fixtures only. Every case
maps 1:1 to an `it(...)`; new file (primitives.test.ts stays M2-focused).

## Cases

**Seam**

- `NULL_OPS` includes `prime`/`defuse`/`charge` as callable no-ops.
- `spyOps` (L5-extended) records exactly one `prime` with the right
  `mobUid` + `fuseTicks` from `prime(ops, uid, ticks)`; same for `defuse`;
  `charge` records `(uid, true)`.

**Constants (regression lock — same discipline as `ARROW_CONSTS`)**

- `DEFAULT_FUSE === 30` (vanilla expiry — the fallback-ladder fuse).
- `CHARGE_MIN_TIER === 4`.

**Fuse timing math**

- `remainingFuse`: full at `tick === primeTick`; decreases 1/tick; clamped
  to 0 after expiry (never negative); non-increasing over 200t.
- `strikeDelay`: positive when flight < fuse − margin; **null when
  `flightTicks ≥ fuseTicks`** (never late); custom margin widens the window.
- Solver integration: `solveFling(from, to, remaining)` on a reachable pair
  gives `|v| ≤ FLING_MAX_SPEED`; solving with the *full* fuse instead lands
  late (arrival > fuse) — proves the solver must consume remaining fuse.

**Charge gate**

- `chargeAllowed`: false tiers 1–3, true tiers 4–5.
- `charge(ops, uid, tier)`: no ops call below `CHARGE_MIN_TIER`; exactly one
  `charge(uid, true)` at/above.

## Harness additions this suite uses

`spyOps()` grows `prime`/`defuse`/`charge` recorders (lands with the seam —
`fuse.plan.md` WP1).

## Deferred to arena (recorded, per VERIFY #3 residue)

Live swell + hiss under squad pressure (AI-gate caveat) · NBT `Fuse` length
in combat · charge spectacle (#3c). Gate items in `plans/M3/README.md`, not
suite cases.