# reach.plan.md — ReachClass solver (M4.5 WP2)

Spec: `reach.ts` header + `design/15-terrain-warfare.md` §3. Suite:
`reach.test.md` (same folder; folds `tests/reachability.md` design cases).
Status: **landed** (code + tests).

## Acceptance

- [x] `classifyReach(structure, origin, target, kit)` — pure over the
      cached StructureProbe + kit gates; zero probes of its own;
      `structure === null ⇒ null` (no claim, fail-open).
- [x] Closed ladder (type-level + runtime locked): walk < parkour <
      squeeze < climb < boost < bridge < plunge < sealed — effort order is
      the law; no class requires teleport/flight/NoAI (no-cheat law).
- [x] Bridge rung gates (15 §3): enderman present (composition) ∧
      whitelist material along route (geometry, via `ReachKit.hasMaterial`)
      ∧ target not buried (buried ⇒ plunge/sealed only — mobs never mine).
      No enderman ⇒ rung absent. Attention gate is scheduling-side (07
      look rule suspends placement live), not classification.
- [x] Tick-cost model: per-class `{per, fixed}` × distance; plunge/sealed
      cost 0 (fire, no body travel); costs scale with effort.
- [x] `ReachKit` (terrain/_types.ts) + `ScanInput.origin/kit` — the solver
      inputs the scan wires; `TerrainBonus.reach` carries the answer.

## Findings encoded

- Geometry is heuristic-by-design (the probe reads approximate 09's kits);
  the profiles in `reach.test.ts` lock the current reading. Arena
  observation may retune constants, never the ladder order.
- Scoring interplay (reachFit/reachMismatch, 15 §5) lives in
  `brain/scoring.ts` `siegeTerms` — penalty, never ban (16).