# kubejs/server_scripts/mcagi/strat/ — Design Summary

One file per composition-keyed strat plus the registry. This folder is where
decisions live — step scripts orchestrate primitives (L1–L5) and mob behavior
helpers into set plays. Full catalog: `design/05-strat-catalog.md`.

## Files

| File | Owns |
|---|---|
| `_types.ts` | `StratDef` interface |
| `index.ts` | `STRATS` registry (array; registry index = deterministic scoring tie-break) |
| `<key>.ts` | One strat per file, named by composition key |

## StratDef shape

```ts
interface StratDef {
  key: string;                // registry / kill-switch key
  required: Role[];           // ordered; missing member → not a candidate
  baseWeight: number;         // scoring (decayed by M5 telemetry if boring)
  steps: StepDef[];           // ordered; each: run(), done(), broken(), timeout
  flags: keyof Config['strats'];
}
```

Step functions are plain TS calling primitives and mob modules; they return
`true` when their completion condition is met. `isBroken()` → break → regroup →
rescore. Every step has a timeout (`60 × cooldownMult`) — strats must never
deadlock; breaks degrade, never crash the loop.

## v1 catalog (40 strats = v1.1's 32 + v1.2's 8, 16-strat-expansion.md)

- **Solo (5):** `zombie`, `skeleton`, `creeper`, `spider`, `enderman_solo`
- **Pairs (10):** `zombie_skeleton`, `zombie_creeper`, `skeleton_creeper`,
  `zombie_zombie`, `spider_spider`, `spider_skeleton`, `spider_creeper`,
  `creeper_creeper`, `skeleton_skeleton`, `spider_zombie`
- **Triples (11):** `zombie_skeleton_skeleton`, `zombie_skeleton_spider`,
  `skeleton_skeleton_creeper`, `skeleton_zombie_creeper`, `baby_zombie_spider`,
  `baby_zombie_skeleton`, `baby_zombie_zombie`, `baby_zombie_creeper`,
  `enderman_skeleton`, `enderman_creeper`, `enderman_zombie`
- **Baby solo (1):** `baby_zombie`
- **Quads (1):** `zombie_skeleton_creeper` (Siege Trio)
- **Five-mob set plays (4):** `zombie_zombie_skeleton_skeleton_creeper`
  (Anvil Storm), `spider_zombie_skeleton_skeleton_creeper` (Full Web),
  `enderman_squad`, `full_squad` (composite finale)
- **v1.2 triples (4):** `zombie_zombie_zombie` (Pincer Mill),
  `skeleton_skeleton_skeleton` (Rolling Barrage), `spider_spider_spider`
  (Triple Web), `creeper_creeper_creeper` (Fuse Triangle)
- **v1.2 siege (4):** `skeleton_creeper_creeper` (Demolition Team),
  `spider_creeper_creeper` (No Safe Side), `zombie_creeper_creeper`
  (Sapper Pair), `enderman_spider` (Sealed Web) — mechanics: 15-terrain-warfare
- `spider_any` is a wrap-layer addon (spider behavior reacting to squad state),
  not a registry entry.

## Rules

- A strat file never imports another strat or mob file — only `primitives/*`,
  `state`, `config`, and mob registry helpers via the runner.
- Terrain-awareness reads the squad's cached `TerrainBonus` (lavaNear, ledgeNear,
  coverInLane, openSky, enclosed, crowd) — never rescans terrain in a step.
- Signature plays obey settled physics: creepers are inert (frozen from prime;
  flinging is a *launcher's* job), skeletons fire double **burst** volleys by
  default (one arrow per draw, i-frame-spaced arrivals) and triple on long
  prediction windows, spiders exploit the vanilla gaze-freeze,
  enderman building follows `design/07` plausibility rules.
- Adding a strat later = new file + one registry line + optional flag. No
  brain/tick/state changes required.