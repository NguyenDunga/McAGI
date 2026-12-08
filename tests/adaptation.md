# adaptation — Tags, Bonus & Quirk-Dispatch Suite

Covers the adaptation layer (10): tag clocks, reactive re-score rate limiting,
`PlayerBonus` math (shared with scoring suite), and duel dispatch purity.

## Cases

**Tag decay (pure clock math)**
- Each tag sets with its configured decay (`rangedDecay` 200 … `gappleDecay` 300);
  refresh-on-event resets the clock; expiry removes the tag exactly at 0.
- Two events of different tag types never clobber each other (independent clocks).

**Reactive re-score**
- Tag event → squad dirty → `rescoreCd = 0`; rate limit: one reactive re-score
  per `reactiveRescoreCd` (20t) — a burst of 5 events in 3t triggers one re-score.
- Dirty-marking is a pure function of (TagEvent, SquadState) — no side effects
  beyond the flag.

**Quirk dispatch (duel.ts)**
- Each dispatch row of 10's table triggers its owner exactly once per window:
  rangedTag+no-cover → cover-assist trigger (≤2 placements, 4t spacing);
  shieldTag → hold-fire + rear-arc re-route flag; pearlTag → LOS-poll double +
  cohesion re-center on last known pos.
- Dispatch is deterministic given (tags, bonus, squad state) — golden-table test
  over a matrix of tag combinations.

**Peek controller (orbit.peek)**
- Out → volley → snap-back converges inside `peekWindow` (20t) from anchor;
  volley gate respects `techCd['peek']`.

**Cover-assist plausibility**
- 07 rules enforced under tag trigger: ≤2 whitelist blocks, shooter↔player
  segment cells only, rate limit honored; whitelist empty → no assist, duel
  proceeds (no cheating for the win).
