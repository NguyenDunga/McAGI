# terrain.plan.md — TerrainBonus scanner (M3 · WP2)

**Specs:** `design/02` (terms), `design/04` (scoring reads), `design/08`
(budget: ≤40 spot probes, squad creation + commit only). **Depends on:**
nothing (probe is injected). **Blocks:** WP4 (variant pickers, line-clear).

Real `TerrainBonus` — the fields exist on `SquadState.terrain` but are zero
everywhere (`zeroTerrain()`). Pure over an injected probe port, same purity
shape as the ops seam: zero KubeJS imports, no chunk loads, fail-open.

## File split (size rule ≤120 forces it)

```
terrain/
  _types.ts   — TerrainProbe port + BlockSample (types only)
  terms.ts    — per-term pure scanners: lavaNear, ledgeNear, coverInLane,
                openSky, enclosed — each takes probe + budget counter
  scan.ts     — scanTerrain(probe, input): TerrainBonus — hard budget cap
                (40 probes; unfilled terms stay 0) + the wiring shape for
                squad-creation/commit callers (crowd = player count, no probe)
```

## The probe port

```ts
interface TerrainProbe {
    blockAt(x: number, y: number, z: number): BlockSample | null;
    // null = probe failure or unloaded chunk — NEVER force-loads, never throws
}
interface BlockSample { solid: boolean; lava: boolean }
```

`main.ts` implements against KubeJS level access once it's written; tests use
a counting fake (`fakeProbe`, see `terrain.test.md`).

## Budget split (≤40 per scan — 08 law, locked by test)

- lava/ledge ring within 6 of target: ≤24 probes.
- coverInLane ray-march target→each ranged member: ≤8/member, capped.
- openSky/enclosed column above target: ≤8.
- crowd: counts players within 8 from state input — zero probes.

## Wiring

- Called at **squad creation + strat commit only**; result cached into
  `squad.terrain`; every step keeps reading the cache (law — no in-step
  rescan).
- Scanner failure ⇒ `zeroTerrain()`: scoring degrades to baseWeight, strats
  still commit (14 fail-open).
- `TerrainBonus` stays **numeric** as shipped in state.ts (design/02's
  boolean sketch is superseded by the code; `terrainTerms` reads numbers).

## Acceptance

- [ ] Zero KubeJS imports (probe injected); no chunk-load path in module.
- [ ] Hard cap provable by counting fake probe; budget exhaustion degrades,
      never throws.
- [ ] ≤120 lines/file, ≤60 lines/function.