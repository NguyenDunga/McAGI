# mobs.test.md — `mobs/mobs.test.ts`

Pure helpers over harness fixtures; no game imports. Maps 1:1 to `it(...)`.

## Cases

**zombie lane geometry**

- `laneBlockPoint` midpoint (t = 0.5) is the segment midpoint; t = 0.35
  biases toward the player (exact interpolation on an oblique segment).
- Player and ally at the same point ⇒ that point, no NaN.
- `slideVel`: direction toward the point, magnitude = min(maxSpeed, dist);
  already-at-point ⇒ zero vector.
- `facingAngles` matches `rotation.lookAngles` (re-export equality).

**skeleton range controller**

- `rangeMode`: player at 5 ⇒ `backpedal`; at 12 ⇒ `orbit`; at 20 ⇒ `orbit`
  (closing drift), never `hold` for dist > BACKPEDAL_DIST.
- `rangeVel` backpedal: velocity points away from the player, magnitude =
  min(speed, dist-based cap).
- `rangeVel` orbit: tangential to the player radius, clamped to
  `maxNudgeSpeed` (never exceeds the cosmetic cap).
- `crossfireOffset`: 0, 6, 12 for indices 0, 1, 2.

**volleyPlan (the shared volley brain — burst fire)**

- Cooldown ready + schedule exists ⇒ first call returns the **low** arrow +
  look angle and consumes the `volley` tech key at `40 × cooldownMult`;
  subsequent calls return the high arrow on the next phase (spacing =
  `volleySpreadTicks`), then `null` with the burst state cleared — never two
  arrows on one phase (one arrow per draw, back-to-back).
- Arrivals spaced one i-frame window: the two beats' `arriveAt` differ ≈
  `PLAYER_IFRAME_GAP` (11t) — each lands as the previous damage registers;
  a beat that can't meet the spacing is dropped, never fired into i-frames.
- Knockback-reactive beat 2: with `knockbackRes = 0` the second beat's aim
  point differs from the naive (no-knockback) aim; with `knockbackRes = 1`
  it converges to the naive aim (graceful degradation).
- Cooldown not ready ⇒ `null`, tech key untouched.
- Unreachable target (solve `null`) ⇒ `null` — never fires blind, no tech
  consumed; burst state never created.
- Interrupted burst (strat breaks mid-schedule) ⇒ state cleared; the next
  volley starts fresh as a single first beat.
- Triple gate: `trackedTicks` below `predictWindow` ⇒ schedule has exactly
  2 beats (double); M2 never emits a third arrow.
- Origin is eye height: `from.y = pos.y + 1.4`.

**registry**

- `behaviorFor("zombie")` / `behaviorFor("skeleton")` round-trip with the
  right preference roles (`["shield","any"]` / `["range"]`).
- `behaviorFor("creeper")` ⇒ null (M3 — not registered yet).
- `BEHAVIORS` order stable (append-only contract).

## M3 section — creeper (WP3)

**Registry** (the M2 case `behaviorFor("creeper") ⇒ null` is *struck* in the
same change — it was a dated placeholder, not a law)

- `behaviorFor("creeper")` round-trips with `roles: ["demo"]`.
- `BEHAVIORS` order: creeper appended after zombie/skeleton (append-only).

**Hesitation quirk (pure predicate)**

- `hesitationRoll(tier, roll)`: false for tiers 3–5 at any roll; tiers 1–2
  true iff `roll < 0.2`; boundary `roll === 0.2` false; deterministic.

**Inert law (structural)**

- Source-level assertion (read the file): `mobs/creeper.ts` imports nothing
  from `primitives/motion.js` and exports no function returning a `Vec3`
  velocity — the inert rule as a test, not just a review habit.