# reachability — ReachClass Solver Suite

Covers the reachability solver (15 §3): cheapest-reaching-class ordering,
`sealed` detection, and the no-cheat law. Pure function over the mock world's
step map + `StructureProbe` fixtures.

## Cases

- **Ordering**: profiles where multiple classes reach — solver returns the
  cheapest (walk < parkour < squeeze < climb < boost < plunge).
- **Parkour chains**: vault-able wall, staircase, 3-drop, corridor profiles →
  'parkour' reached or correctly reported unreachable.
- **Squeeze**: 1-wide/1-high gaps → 'squeeze' (baby/spider kit only).
- **Climb**: wall faces within climb kit → 'climb' (spider/baby).
- **Boost**: blast-boost / step-pyramid reachability at height ≥4.
- **Plunge**: roof gap or arc-clearing geometry → 'plunge' (fire solution
  exists; solver-checked apex rule from 15 §7).
- **Sealed**: thick stone everywhere, no roof gap, no arc — 'sealed' reported,
  never forced into another class.
- **No-cheat law (assertion suite)**: no profile may yield a class requiring
  teleport, flight, or NoAI — the solver's class list is closed (type-level +
  runtime assertion).
- **Scoring interplay**: reachFit +2 / reachMismatch −4 pairing table (15 §5)
  shared with `scoring.md` fixtures.

## Non-goals

Real pathfinding cost/perf (arena + 08 budgets); movement execution itself
(`movement.md`).
