# duel.ts — Reactive trigger routing

The dispatcher: turns tag events and `PlayerBonus` changes into squad reactions.
It **triggers** quirks — it never implements choreography (that lives in mob
modules and movement callers).

## Reactive re-score

- Tag event or bonus change → mark squad dirty → `rescoreCd = 0` → immediate
  re-score on the leader's next brain phase (no waiting for `rescoreInterval`).
- Rate limit: one reactive re-score per `config.reactiveRescoreCd` (20t) per
  squad — thrash guard.

## Quirk dispatch (catalog gains no entries — quirks only, `spider_any` pattern)

| Trigger | Reaction | Owner |
|---|---|---|
| `rangedTag` + no `coverInLane` | enderman **cover assist**: place ≤2 whitelist blocks shooter↔player (2×4t = 8t, inside one reload window; full 07 plausibility) | `mobs/enderman.ts` |
| `rangedTag` | skeletons take **peek geometry**: `orbit.peek(anchor, outDist, peekWindow)` — out → volley → snap back in the reload gap | `mobs/skeleton.ts` |
| `shieldTag` | front volleys hold fire; zombie lane-blocks re-route to the **rear arc**; spiders/babies take flank slots | zombie/spider/skeleton modules |
| `builderTag` + thin wall (≤2) | line-clear family (skeleton_creeper, mortar) re-scores up | brain scoring only |
| `pearlTag` | no pursuit cheats: normal rescan from new pos; LOS poll ×2 for 100t; cohesion re-centers on last known pos | brain + LOS poll |
| `gappleTag` | sustained pressure — disengage/retreat choreography suppressed | brain scoring only |

## Rules

- Dispatch is a pure function of (tags, bonus, squad state) — testable.
- Quirk bodies stay in their owning mob files; duel.ts adds no movement or
  block-placement logic of its own.