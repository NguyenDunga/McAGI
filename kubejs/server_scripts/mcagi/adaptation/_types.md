# _types.ts — Adaptation types

Shared types for the adaptation layer. No logic — contracts only.

## Tag

```ts
type Tag = 'ranged' | 'melee' | 'shield' | 'builder' | 'pearl' | 'gapple';
```

Stored on `PlayerState.tags: Map<Tag, decayTicks>` (state.ts) — remaining
ticks, decremented per tick, refreshed to the tag's `config` decay on re-observe.

## TagEvent

```ts
interface TagEvent { tag: Tag; source: 'held' | 'action'; tick: number; }
```

Emitted by `observe.ts`; consumed by `tags.ts` (store update) and `duel.ts`
(dirty-marking). Pure data — testable without the game.

## PlayerBonus

```ts
interface PlayerBonus {
  peekLane: boolean;      // cover between ranged member & player, open sky
  duelWindow: boolean;    // rangedTag && observable reload gap
  shieldPunish: boolean;  // shieldTag && rear-arc-capable composition
  sealValue: boolean;     // builderTag && enclosed
  arrowFarmRisk: boolean; // rangedTag && no cover/peek option (−3)
}
```

Cached on `SquadState.playerBonus` beside `TerrainBonus`; recomputed only at
tag events and rescore — never mid-step.

## GroupBonus (19 — multiplayer)

```ts
interface GroupBonus {
  pincer: boolean;         // multi-pin finisher geometry available (group ≥ 2)
  crossfireValue: boolean; // ≥2 range members && group ≥ 2
  splitValue: boolean;     // map pins ≥2 && strat has flank/shield steps
  boxCoverageGap: boolean; // box/fuse finisher, group ≥ 2, group not covered (−2)
}
```

Cached on `SquadState` beside `PlayerBonus`; derived from the group's live
tags + the engagement map — recomputed on clustering, rescore, and tag events,
never mid-step.