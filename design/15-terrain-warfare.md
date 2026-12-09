# 15 — Terrain Warfare (Siege, Demolition, Reachability)

Docs 00–14 choreograph squads *against the player*; this doc choreographs them
*against the world*. A player who walls into a house, pillars a tower, or
retreats to a ledge is not "covered" — they are **inside a structure**, and a
structure is a target. This doc owns: structure reads, the demolition ladder,
enderman block handling (put **and take**), the reachability solver, the
anti-camp ladder, and plunging fire.

Settled laws it inherits: brain-only (R1), no custom entities (R2), enderman
`setBlock` plausibility (R5, extended by §4 pickup rules), no fairness (R3),
assume default gamerules — `mobGriefing: true` is assumed; griefing-off servers
lose demolition value and strats rescore around it (14 fallbacks).

---

## 1. Structure reads (the squad finally sees buildings)

`TerrainBonus` (02) gains a cached **`StructureProbe`**, computed with the same
terrain scan (≤40 spot probes, never mid-step):

```ts
interface StructureProbe {
  kind: 'open' | 'house' | 'tower' | 'pit' | 'natural';
  //   open    — no enclosure; everything already known
  //   house   — ≥3 wall faces within 3 of target + roof/ceiling above
  //   tower   — pillar height ≥3 above target stand point
  //   pit     — target ≥3 below squad-centroid average y (dig-in / hole)
  //   natural — enclosure exists but no placed-looking faces (cave/cliff)
  wallFaces: number;            // 0–4 solid faces within 3 blocks
  roofAbove: boolean;           // solid within 4 above target head
  doorCells: Uuid-free cell list; // air cells at floor level in a wall face
                                   // (≤6 cells — entrances/exits)
  breachable: boolean;          // ≥1 wall face is blast-soft (dirt, wood,
                                   //   sand, gravel — NOT stone/obsidian tier)
  thickWalls: boolean;          // ≥2-block-thick faces (builderTag context)
}
```

- `doorCells` are found by scanning each wall face's floor-level line for air —
  cheap and exact enough: a "door" is just an air gap, sealed or not.
- `breachable` classifies faces by *what an explosion actually removes* — read
  block ids from the probe, compare against a soft-block const list in
  `config.ts` (VERIFY #14 confirms carve behavior per block). Stone bricks
  survive small blasts: `breachable=false` sends the squad to §6 ladder rung 2+
  instead of wasting fuses.
- Recomputed on squad creation, strat commit, and `builderTag` events (the
  player is actively building → re-read) — same caching law as `TerrainBonus`.

## 2. The demolition ladder (how a house actually dies)

Ordered by cost; the scoring layer (§5) prefers cheap rungs:

1. **Plunging fire** (free) — §7. Works through roofs *without* demolition.
2. **Point breach** — one primed creeper detonated **against a wall face**
   (positioned by L1 approach; the creeper stays inert-law-clean: it walks to
   the face under VANILLA policy pre-prime, primes, freezes *at the face*).
   Blast removes the soft cells → a **breach mouth**.
3. **Chain breach** — 2+ creepers, staggered primes at *different* faces or
   successive depths of the same face: each blast opens the next lane. Break
   conditions per fuse independent — one dud doesn't stall the ladder.
4. **Breach-mouth funnel** — the payoff step: while the post-blast debris
   settles, melee strats **funnel through the mouth** (MANUAL lane through the
   air cells) while ranged strats take plunging fire *into* the room. The
   breach is a door the squad builds with explosions.
5. **Enderman reclamation** (§4) — not destruction but *deconstruction*: the
   enderman takes the house apart block by block and reuses it. The slowest,
   coldest rung — for sieges measured in minutes.

**Timing law:** explosion → funnel is choreographed in ticks, not vibes — the
breach step's `run()` watches the mouth cells (probe, cached) flip to air and
advances the funnel on the same brain phase. No "wait 3 seconds then charge".

## 3. Reachability solver (the "reachable if you try hard" case)

Before committing, the squad answers: **can anyone physically reach the
player's stand point?** A pure function over the cached probe + a local step
map (same budget as `takeHeight`, 09):

```ts
type ReachClass =
  | 'walk'      // vanilla path reaches (open ground, doors)
  | 'parkour'   // vault/stairHop/scramble/dropControl chain reaches it
  | 'squeeze'   // 1-block gap / 1-high crawl (baby, spider) reaches it
  | 'climb'     // wall-climb + ladder-jump reaches it (spider/baby kit)
  | 'boost'     // blast-boost or enderman step-pyramid reaches it
  | 'bridge'    // enderman-built path — exists only with an enderman in the squad
  | 'plunge'    // nobody walks there, but plunging fire (§7) covers it
  | 'sealed';   // neither body nor fire solution exists
```

- The solver tries classes **in order of effort** and returns the cheapest that
  reaches — effort is real: parkour jumps, climbs, and squeezes are all things
  the mobs' *existing* movement can do (09). **No class involves teleporting,
  flying, or NoAI cheats.** "Try hard enough" means athletic, never impossible.
- `sealed` is rare and meaningful: a player fully walled in behind thick
  stone with no roof gap. It is **not** an idle state — §6 decides the response.
- Reachability feeds scoring as a hard filter: a strat whose steps require
  physical presence is not a candidate when `ReachClass = 'plunge' | 'sealed'`;
  a strat whose steps are fire-only is *penalized* when bodies could reach
  (why siege a guy you can just chase?).

### The bridge rung — when the squad builds a path instead of jumping one

Sky-bases, moats, and raised far targets are ReachClass cases, not pathfinding
problems: the solver answers *can a body reach the player, and by what*.
`bridge` sits between `boost` and `plunge` — building is the athletic-expensive
answer (rate-limited ≤1/4t per enderman, visible, gaze-suspendable), so it only
outranks "nobody reaches physically." Three gates, all pure:

1. **Composition** — the rung exists only when the squad holds an enderman.
   None ⇒ the solver falls through to `plunge`/`sealed` and §6 decides; a
   sky-base without an enderman is a plunging-fire/bait-out problem, not a
   bridging one.
2. **Geometry** — buildability under 07: whitelist ∩ present-within-16 **along
   the route**. A void route is unbridgeable (nothing to place) — the natural
   limiter; getting *up* to height is the step-pyramid/pillar case, horizontal
   spans need material near the line.
3. **Attention** — bridging is scheduled only while the squad holds the
   player's gaze elsewhere (bait-box, 05). The vanilla look rule suspends
   placement on sight — never bridge under a watched enderman.

Cost model: the solver returns the class **plus an estimated tick cost**
(`cells × 4t` + travel); scoring prefers any cheaper physical reach that exists.
`bridge` wins when every class above it fails with an enderman present, or when
the built route is cheaper than the §6 breach ladder (rung-3 vs rung-1 compare).

**Buried targets are never bridged or dug.** Mobs never mine — no block break
outside explosions; digging reads as griefing, breach reads as spectacle. An
underground base resolves to `plunge`/`sealed` → §6: breach the soft wall, or
seal-out the exits — the player digs *our* way out.

Execution side: `mobs/boxplan.ts` `routePlan` (M4 WP2) — the solver decides
*when* to bridge, the enderman behavior decides *how* (07 rules, exact-reverse
teeardown).

## 4. Enderman block handling — put **and take**

07 owns placement plausibility. This section extends it to **pickup**, which is
the vanilla fact the mod has been respecting all along: endermen *carry blocks*.

### Pickup rules (the take-down answer)

- An enderman may **remove a block it is facing within 4 blocks** (same reach
  rule as placement) **iff** the block is on the pickable whitelist (VERIFY #5)
  — exactly the set vanilla endermen pick up on their own. Stone-tier blocks
  vanilla endermen refuse are never taken.
- Rate limit mirrors placement: ≤1 pickup per 4 ticks, with the vanilla pickup
  sound — reads as "angry builder dismantling", not god-mode.
- The taken block enters the plan's **held ledger** (same ledger that tracks
  placed cells for teardown, 07). An enderman carries **one block at a time**
  (vanilla truth) — multi-block dismantling is sequential.
- Implementation (18): `getCarriedBlock()` / `setCarriedBlock(BlockState)` are
  **public** in MC 1.21.1 — the ledger reads/writes the held block natively;
  no reflection, no access transformer.
- **Deterrence is vanilla and absolute**: if the player looks (crosshair rule,
  07), the enderman **drops the held block** where it stands and suspends.
  Stealing under the player's gaze is impossible; stealing while the squad's
  front duo baits is the whole point.
- A pickup is a **`setBlock(air)` under the same plausibility rules as a
  placement** — R5 covers removal-by-enderman because removal *is* the vanilla
  pickup behavior. Non-whitelist and out-of-reach blocks are untouchable:
  obsidian floors, iron doors, and player treasure chests are safe. That
  boundary is the fairness the design keeps (07: digging always works).

### Reclamation behavior (siege role)

- `reclaimPlan(wallFaces)`: the enderman systematically strips a house —
  pick face block → carry (vanilla carry) → place it into **its own plan**
  (tomb walls, seam-seal, step pyramid). The house is not destroyed; it is
  **stolen and rebuilt around the player**. Coldest spectacle in the pack.
- If the plan has no use for stolen blocks (no tomb to build), the enderman
  drops them at the plan edge (vanilla drop) — never凭空 erased, never dumped
  in the player's face as grief spam.
- `builderTag` interplay: an actively-building player triggers re-probes; a
  reclamation enderman and a building player is a **block-chess duel** — the
  squad's front strats buy the enderman its 4t-per-block tempo.

## 5. Scoring additions

`TerrainBonus` consumers gain (04 formulas extend, no new registry concepts):

```
+ siegeValue       +2   // StructureProbe.kind house/tower && strats on the
                        //   demolition ladder are candidates (breach/funnel)
+ plungeValue      +2   // roofAbove && ranged strats (plunging fire covers it)
− wastedFuses      −3   // breach steps when breachable=false (stone house)
+ reachFit         +2   // committed strat's movement demand == ReachClass
                        //   (parkour strat on 'parkour', fire strat on 'plunge')
− reachMismatch    −4   // presence strat vs 'plunge'/'sealed' — excluded anyway,
                        //   but fire strat ignored when 'walk' (penalty not ban,
                        //   so a cornered squad still does *something*)
```

## 6. Anti-camp ladder (the no-safe-corner doctrine)

When `ReachClass ∈ {'plunge','sealed'}` or `StructureProbe.kind ∈
{'house','tower','pit'}`, **waiting is not a strat** — the squad must resolve
the structure. Priority ladder (first executable rung wins scoring):

1. **Breach** — §2 ladder (soft walls → fuses; hard walls → rung 4/5 instead).
2. **Plunge** — §7 fire over/into the structure while bodies reposition
   (parkour to roof access, squeeze through gaps, climb the outside).
3. **Seal-out** — enderman seals `doorCells` from outside (placement rules) so
   the player must dig out **into** the box the squad controls; spiders take
   leap slots at the sealed seams; fuses prime near seams.
4. **Bait-out** — real misdirection only (§8): a genuinely retreating mob, a
   genuinely repositioning skeleton — the player's *real* instinct to follow
   open ground is the trap. Pressure concentrates on the least-covered exit
   (`doorCells` ∩ open-sky direction).

A `sealed` result with hard stone everywhere still runs rung 2+3: plunging
fire needs only a roof gap or an arc that clears the wall top (solver-checked,
§7), and sealing turns "safe hole" into "tomb with one door — and the door is
a fist" (05 `enderman_zombie` law, applied to architecture).

## 7. Plunging fire (no roof is safe)

The double volley's **high arc already exists** (03 L2). This doctrine gives it
a job: when `roofAbove` or `coverInLane` would block a flat shot, the volley
solver picks the trajectory whose **apex clears the occluder** and whose
descent segment lands on the target — *plunging fire*.

- Solver rule: for the high-arc candidate, require `apex_y > occluder_y + 1`
  and a clear descent ray to the target point (probe-checked along the arc's
  last 4 blocks — cheap, cached). If no candidate clears, the strat degrades
  (hold fire, rescore toward breach/seal rungs) — **never fires into a wall**.
- LOS semantics stay honest: the shooter needs LOS to the *area*, not a flat
  line to the body. Skeletons `lookAt` the predicted point as usual — the draw
  sound tells, the arc shows.
- Scoring: `coverInLane` stops being purely positive for line-clear strats —
  under `roofAbove`, cover converts to `plungeValue` for ranged strats and
  `siegeValue` for breach strats. Cover is never *free* anymore.
- VERIFY #15: confirm arrow trajectories clear wall tops and land inside
  structures (spawn geometry at skeleton head height vs roof edge).

## 8. Misdirection doctrine (real actions only)

The pack's tells are sacred (00: vanilla cues are the *only* tells). Therefore:

- **No fake cues, ever.** No `playsound` of a fake hiss, no fabricated draw
  sounds, no NBT lies. Every sound the player hears corresponds to a real
  event. Trust in tells is what makes the real ones scary.
- **Misdirection is truth, arranged.** A zombie that "peels off" is genuinely
  repositioning; a skeleton that stops firing is genuinely on cooldown; a
  squad that "breaks" is genuinely regrouping. The player's read is correct —
  the squad just spends the opening somewhere smarter. Bait strats (05
  `enderman_squad`, §6 rung 4) are the extreme case: the retreat is real,
  the trap is where the retreat *lands*.
- Rejected idea on record: sound spoofing / phantom cues. Rejected because it
  converts the game's honest audio language into noise — boring deaths become
  *unfair* deaths, which the north star forbids from the other direction.
