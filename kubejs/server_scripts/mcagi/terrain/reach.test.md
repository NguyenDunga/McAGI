# reach.test.md — ReachClass solver suite (M4.5 WP2)

Folds the `tests/reachability.md` design cases. 1:1 with `reach.test.ts`.
Pure solver over StructureProbe fixtures — zero probes, zero game imports.

- **Ordering**: open ground ⇒ walk even with every kit; low thin wall ⇒
  parkour (beats squeeze/climb); thick wall + door + athletic ⇒ squeeze;
  thick wall no door + athletic ⇒ climb; 3-face ring + boosters ⇒ boost,
  no boosters ⇒ falls to plunge.
- **Bridge rung**: enderman + material ⇒ bridge with tick-cost > 0;
  no enderman ⇒ rung absent (plunge/sealed); void route (no material) ⇒
  unbridgeable; buried target (drop ≥3) ⇒ never bridge.
- **Plunge**: roof gap ∨ thin walls ∨ soft faces ∨ doors ⇒ plunge (a face
  must exist — no face + no roof is plain walk).
- **Sealed**: thick stone + full roof + no door + no kit ⇒ sealed, never
  forced into another class (athletic kit changes nothing).
- **No-cheat law**: every profile × kit yields a class inside the closed
  `CLASS_ORDER` (runtime assertion of the type-level law).
- **Costs**: walk < parkour on the same distance; sealed costs 0.
- **Scoring interplay**: reachFit/reachMismatch pairing table lives in
  `strat.test.md` M4.5 (siegeTerms cases) — shared fixtures per 16.