# structure.plan.md — StructureProbe reads (M4.5 WP1)

Spec: `structure.ts` header + `design/15-terrain-warfare.md` §1. Suite:
`structure.test.md` (same folder). Status: **landed** (code + tests).

## Acceptance

- [x] `scanStructure(probe, budget, target, originY?)` — pure over the
      injected `TerrainProbe`, shares the scan `Budget`, fixed probe order
      (4 faces × 3 → roof 2 → pillar 2; ≤16 probes), never throws.
- [x] `wallFaces` 0–4 (near OR mid solid on a cardinal face, d ≤ 2),
      `faceDirs` names the solid bearings (breach aim / seal geometry).
- [x] `roofAbove` — solid within 4 above the head (y+3/y+4).
- [x] `doorCells` — air cell under a lintel in a face, capped at 6
      ("a door is just an air gap", 15 §1).
- [x] `breachable` — face block ids on `config.SOFT_BLOCKS` only; unknown
      ids count as NOT soft (conservative — never waste fuses on stone).
- [x] `thickWalls` — near AND mid solid on the same face.
- [x] `kind`: pit (centroid drop ≥3, needs `originY`) → tower (pillar:
      ground under feet, air beside, no walls/roof) → house (≥3 faces +
      roof) → natural (≥3 faces, no roof) → open.
- [x] Wired into `scanTerrain` (order: ring → **structure** → column →
      lane — structure gates commits, the lane degrades first when the
      40-probe budget binds).
- [x] TerrainBonus carries `structure: StructureProbe | null` (null =
      no claim, fail-open); shape locked in `state/reads.ts`.

## Findings encoded

- `BlockSample` grew an optional `id` — fixtures that don't model ids get
  the conservative (not-soft) classification for free.
- Face thickness is a 2-probe approximation (near+mid); arena observation
  may sharpen it against VERIFY #14's carve table.