# plausibility — Enderman Build-Rules Suite

Covers the 07 plausibility rules as pure plan-validation: whitelist filtering,
reach chains, build order, exclusions, rate limit, teardown. Plans are pure
data (cell lists) — no level mock beyond probe answers.

## Cases

**Whitelist ∩ nearby**
- Plan cells filtered to whitelist ∩ blocks present within 16 (probe fixture).
- Whitelist-empty neighborhood → plan rejected; enderman falls back to vanilla
  (plan returns `null`, caller degrades — never partial placement).
- Desert scenario yields sand-only plans; cave scenario stone-only (terrain
  shapes the box — 07).

**Reach chains**
- First cell ≤4 blocks euclidean of enderman; subsequent cells may chain from
  previously placed cells; a chain cell >4 from enderman AND unchained → rejected.
- Floating support rule: no unsupported cell >1 above ground unless supported
  later in the same plan; build order violations (roof before walls) → rejected
  or reordered per plan rules.

**Exclusions**
- Cell inside player hitbox → rejected; water-source conflict → rejected.
- Only air→whitelist adds; `clear` limited to the plan's own cells (teardown
  ledger check).

**Rate limit & deterrence**
- ≤1 placement per 4t: a 10-cell plan takes ≥40t (schedule arithmetic).
- Suspension: observed >1s pauses the plan; suspension >5s reports step broken
  (07 failure modes) — clock-driven pure math.
- Placed-block-count drop (player mining) triggers pattern switch wall/full-cage
  or abort — count-delta detection is pure given a placement ledger.
