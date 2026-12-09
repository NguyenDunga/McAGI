# terrain.test.md — `terrain/terrain.test.ts` (M3 · WP2)

Spec: `terrain.plan.md` + design/02 terms + design/08 budget. Pure; no game
imports. Every case maps 1:1 to an `it(...)`.

## Fixture

`fakeProbe(map)` — counting `TerrainProbe` over a sparse
`Map<"x,y,z", BlockSample>`; `calls` counter is the budget assertion. Lands
in `tests/harness.ts` with this suite (fixture encodes the spec).

## Cases

**Budget (the 08 law)**

- `scanTerrain` never exceeds 40 `blockAt` calls for any input — asserted on
  the fake's counter with a maximal map (lava everywhere + ceiling + cover).
- Budget exhaustion degrades, never throws: unfilled terms are 0 when the
  cap hits mid-scan.

**Probe-failure posture (14 fail-open)**

- `blockAt → null` everywhere ⇒ all probed terms 0, `crowd` still counts,
  no throw.
- Mixed map: nulls inside a term's sample set don't corrupt the count.

**Per-term math (hand-built small maps)**

- `lavaNear`: lava within 6 counts; at 7 doesn't; solid non-lava doesn't.
- `ledgeNear`: height drop ≥3 within 6 counts; drop of 2 doesn't.
- `coverInLane`: solid on the target→ranged-member segment counts; empty
  lane ⇒ 0; multiple members ⇒ per-member rays, capped.
- `openSky`: no solid within 8 above target ⇒ positive; ceiling at 3 ⇒ 0.
- `enclosed`: ceiling ≤6 across the sample ⇒ positive; open sky ⇒ 0.
- `crowd`: counts players within 8 of target **without probing**.

**Shape + determinism**

- Result is a full `TerrainBonus` (all six keys, numbers ≥ 0).
- Same map + same input ⇒ identical output (no RNG, no iteration-order
  dependence).