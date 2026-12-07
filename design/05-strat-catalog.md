# 05 — Strat Catalog v1

Registry entry shape (`strat/_types.ts`):

```ts
interface StratDef {
  key: string;                    // matches storage + tag name
  required: Role[];               // ordered; missing → not a candidate (04-*.md)
  baseWeight: number;             // scoring
  steps: StepDef[];               // ordered; each has run(), done(), broken(), timeout
  flags: keyof Config['strats'];  // kill switch
}
```

Step scripts below are written as command-level pseudocode against the L1–L5
primitives (`03-primitives.md`). `aggro(m)` = L1 keeps m attacking the
target player; all movement is L4; arrows are L2; detonations L5.

---

### `zombie` (solo) — *Pressure*
1. L1 lock; L4 charge straight at player, slight arc (ω around player, r=3) to
   deny doorway camping. Broken if player >24 blocks for 40t.
2. On reach: vanilla swing does the work (L1 keeps lock). Body-block variant:
   L4 slide to intercept player→nearest-ranged-ally shot line (if squad has one).

### `skeleton` (solo) — *Anchor*
1. Keep 10–14 blocks: L4 strafe-circle at radius 12; backpedal impulse when
   player <7.
2. Every `cooldown_mult·40t`: L2 ballistic arrow at predicted pos (vanilla draw
   sound = tell). Broken if LOS lost >2s (vanilla rule).

### `creeper` (solo) — *Lurker*
1. L1 lock, approach; no early detonation (save for strats). If cornered
   (player <2.5): vanilla hiss/detonate (boring-death fallback — allowed only
   when nothing better is executable, keeps promise of spectacle *when possible*).

### `spider` (solo or any squad) — *Wrapper*
1. Gaze-lurk: stand still while player looks (vanilla spider rule — free).
2. L4 wall-climb path to a flanking angle (120° off player facing), then orbit
   inward at r=2 ("wrap"): when ≥2 spiders active, they occupy opposite
   orbit slots — surround geometry.
3. On adjacent: L1 + vanilla leap. No effects (R3-12).

### `enderman_solo` — *Boxing*
Full spec in `07-enderman-boxing.md`. Trigger: player alone-or-distracted,
enderman unobserved (vanilla rule). Boxes with semi-cheat plausibility rules.

### `zombie_skeleton` — *Shield & Volley*
1. Zombie L1-locked to *body-block lane* between player and skeleton
   (L4 slide into shot line). Skeleton takes high ground/edge of range.
2. Skeleton: L3 rotate-merge to player predicted pos; L2 arrow over zombie's
   shoulder (solver includes zombie height offset). Repeat every cooldown.
3. Zombie peels: if player within 2 blocks of skeleton, zombie L4 dashes to
   interpose. Broken if skeleton dead or zombie dead.

### `zombie_creeper` — *Launcher / Trapdoor*
Pick sub-variant by terrain bonus (04-*.md): `lava_near>0 || ledge_near>0`
→ **trapdoor**; else → **launch**.
- **launch**: creeper primes (L5, fuse 30t) at 6 blocks from player; L4 fling
  solver sends creeper *under* the player; explosion knocks **zombie** upward/
  into player (blast knockback on mobs is vanilla) while player eats blast +
  fall. Zombie L1 keeps it committed. Broken if creeper dies pre-detonation.
- **trapdoor**: terrain scan finds lava/ledge within 6 of player; creeper
  primes and is flung (L4) to detonate *under* player feet
  (`setblock`-free — explosion destroys the floor block, vanilla griefing,
  R4-18). Broken if no valid spot (player on obsidian, etc).

### `skeleton_creeper` — *Airburst + Line-clear*
1. Skeleton pins player with L2 arrows (keep-still via pressure, not effects).
2. Creeper L5 primes (fuse 40t), L4 flung in arc toward player's *predicted*
   position (solver in 03-*.md), detonates overhead → **airburst**.
3. If `cover_in_lane` bonus > 0: instead, second step detonates the cover
   block (L5 on positioned creeper at block face) → **line-clear**, then
   skeleton re-aims (L3) for a free L2 shot through the new lane.

### `zombie_skeleton_skeleton` — *Crossfire*
1. Zombie shield-front (as above). Two skeletons L3-merged to *different*
   predicted angles (±15°), looses staggered by 6t (L2 ×2, sync bonus) →
   arrow pincer at player's head level. Broken if either skeleton dies.

### `spider_any` (addon to any comp strat) — *Wrap layer*
While the core strat executes, spiders run Wrapper steps simultaneously; when
player is boxed/funneled, spiders take the orbit slots. (Implemented as
spider behavior module reacting to squad state, not a separate registry entry.)

### `enderman_squad` — *Bait-box + Builder route*
1. Front duo (zombie/skeleton) L1-locked, openly advancing (bait).
2. Enderman, unobserved (vanilla rule), executes boxing or builder-route
   (`07-*.md`) on the player's blind side — walls off escape, leaving one
   "false exit" the front duo herds toward.
3. False exit leads into skeleton L2 lane or creeper prime zone. Broken if
   enderman dies or player looks at enderman ≥1s (vanilla deterrence).

### `full_squad` — *The Play* (composite finale)
1. Funnel: zombies interpose L/R, enderman walls flanks (semi-cheat, plausible).
2. Volley: skeletons crossfire down the funnel (as `zombie_skeleton_skeleton`).
3. Finisher by terrain: trapdoor (lava/ledge) or airburst (open sky) or
   panic_pump (≥3 players: prime creeper, shove into pack center, charge, boom).
4. Any step break → regroup → next-best strat (loop, R6-28).

---

## Adding a strat later

1. New file `strat/<key>.ts` implementing `StratDef`.
2. One line in `strat/index.ts` registry.
3. Optional config flag + terrain-bonus hooks.
No brain/tick/state changes (OUTLINE §10.1 rule 2 holds).