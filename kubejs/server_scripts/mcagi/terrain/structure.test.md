# structure.test.md — StructureProbe suite (M4.5 WP1)

1:1 with `structure.test.ts`. Pure over the counting `fakeProbe`; target at
origin. Cases:

- **wallFaces + faceDirs**: one solid cardinal cell ⇒ 1 face named; all
  four ⇒ 4; nothing ⇒ 0.
- **face solidity**: near (d=1) OR mid (d=2) solid counts; d=3 alone does
  not (beyond the probed line).
- **roofAbove**: solid at y+3 or y+4 ⇒ true; nothing ⇒ false.
- **doorCells**: air (d=2) under a solid lintel ⇒ the gap cell; no lintel
  ⇒ no claim; four-faced map stays ≤ DOOR_CAP (6).
- **breachable**: dirt id ⇒ true; stone-bricks id ⇒ false; missing id ⇒
  false (conservative law); `isSoftBlock(undefined)` false.
- **thickWalls**: near+mid solid ⇒ true; near-only ⇒ false.
- **kind**: house = ≥3 faces + roof; natural = ≥3 faces no roof; pit =
  centroid drop ≥3 (and only when `originY` given); tower = pillar reads;
  open = nothing.
- **budget (08 law)**: ≤16 probes on a maximal (all-solid) world; shared
  budget never negative.
- **determinism**: same map + input ⇒ identical probe.