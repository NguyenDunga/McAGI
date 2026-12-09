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

## M4 section — enderman, spider, baby raider (WP2–WP4)

Spec: the `mobs.plan.md` M4 section. `boxplan` cases run over injected
fixtures (whitelist set, presence probe, player hitbox) — `tests/plausibility.md`
folds in here (module-folder convention).

**Registry & profiles**

- `behaviorFor("spider")` ⇒ `roles: ["flank"]`; `behaviorFor("enderman")` ⇒
  `roles: ["utility"]`; both appended after the M3 order (append-only).
- `MobState.variant = "baby"` (zombie) resolves the raider profile with
  `roles: ['flank','shield','any']`; adult zombie unaffected.

**Pattern selection (pure, terrain-driven)**

- `selectPattern`: open ⇒ full cage; wall ⇒ wall-off-exit; cave (ceiling ≤6)
  ⇒ ceiling dome; fluid nearby ⇒ `null` — caller degrades, never partial.

**Plausibility rules (each rule, each case)**

- Whitelist ∩ present-within-16 filtering; whitelist-empty neighborhood ⇒
  plan `null` (never partial placement). Desert fixture yields sand-only,
  cave fixture stone-only — terrain shapes the box (07).
- Reach chains: first cell ≤4 euclidean; a later cell >4 from the enderman is
  accepted **iff** adjacent to a previously placed cell; else rejected.
- Floating support: unsupported cell >1 above ground rejected unless supported
  later in the same plan; roof-before-walls order rejected or reordered.
- Exclusions: cell inside the player hitbox rejected; water-source conflict
  rejected; only air→whitelist adds.
- Rate limit: 10-cell plan schedules ≥40t (schedule arithmetic).
- Teardown: `reverseOnExit` is the exact reverse of the placement ledger
  (order-asserted) — the M4 gate's clean-reverse lock.

**Deterrence & failure (clock-driven pure math)**

- `observed`: crosshair dot > 0.95 within 16 ⇒ suspend; suspension >100t ⇒
  broken flag; dot below threshold or beyond 16 ⇒ placement proceeds.
- `minedThrough`: placed-count drop ⇒ pattern-switch signal (`wall`)
  (detection is pure given the ledger; the switch decision is the caller's).

**Spider geometry**

- `orbitSlot(n, total)`: two spiders get opposite slots; three distribute
  evenly; deterministic for any (n, total).
- `watched`: true only when dot > threshold AND within 16 — never while the
  strat holds a frozen spider (push helpers gate on it).
- `wallClimbTarget`: fluid face / face >8 / no headroom ⇒ `null`; valid face
  returns the re-lock target.
- `gazeLurk` is a no-op (call it — no ops fire; the by-design law as a test).

**Baby raider (pure helpers)**

- `gapFits` matrix: baby passes 1-wide AND 1-high; spider 1-high only;
  adult 1-wide only (hitbox law, 09).
- `dartPlan`/`decoyOrbitSlot`: deterministic under injected `mulberry32`;
  burst-tier params asserted (≤2× cap).
- `ride` availability: spider present + interop flag on ⇒ mount; flag off or
  no spider ⇒ solo-harass degrade (the strat's branch input).

**Structural**

- Source-level: `mobs/enderman.ts` exports no velocity-returning function
  (vanilla-teleport-only law); no hardcoded whitelist anywhere in the folder
  (the tag is injected — datapack-safe).