# 05 — Strat Catalog v1

> **v1.2 note:** 8 siege/triple keys (`zombie_zombie_zombie`,
> `skeleton_skeleton_skeleton`, `spider_spider_spider`, `creeper_creeper_creeper`,
> `skeleton_creeper_creeper`, `spider_creeper_creeper`, `zombie_creeper_creeper`,
> `enderman_spider`) and step upgrades to six strats below are owned by
> `16-strat-expansion.md` using `15-terrain-warfare.md` mechanics. Catalog total:
> **40**. This doc keeps owning the v1.1 entries.

> **Multiplayer note (19):** "player" in every step below is the squad's
> **focus** unless the acting role is bound to an assignee — the engagement
> map (19) spreads `shield`/`flank` pins across the group when the squad is
> ≥ `splitMinSquad`; `range`/`demo` steps always converge on the focus.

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
2. Every `cooldown_mult·40t`: L2 **volley** at predicted pos — default double
   **burst** (two arrows, one at a time per draw — low then high arc to the
   same point; arrivals one i-frame window apart so each lands as the previous
   damage registers; beat 2 aimed through beat 1's expected knockback); triple
   when the tracking window ≥ `predictWindow` (03-*.md). Vanilla draw sound =
   tell of every arrow. Broken if LOS lost >2s (vanilla rule).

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
- **launch**: creeper primes (L5, fuse 30t) and stands frozen — completely
  stationary, vanilla. The **zombie** is the launcher: it strikes the primed
  creeper, and motion-at-impact (L4 `flingCreeper`, 03-*.md) sends it *under*
  the player — reads as a knockback launch, not telekinesis. Explosion knocks
  **zombie** upward/into player (blast knockback on mobs is vanilla — the blast
  doubles as the zombie's boost back into the fight) while player eats blast +
  fall. While the fuse burns, the zombie stays L1-locked on the player — squad
  pressure keeps the player standing next to a stationary fuse. Broken if
  creeper dies pre-detonation.
- **trapdoor**: terrain scan finds lava/ledge within 6 of player; creeper
  primes (freezes) and is struck by a mob (motion-at-impact, L4) to detonate
  *under* player feet
  (`setblock`-free — explosion destroys the floor block, vanilla griefing,
  R4-18). Broken if no valid spot (player on obsidian, etc).

### `skeleton_creeper` — *Airburst + Line-clear*
1. Skeleton pins player with L2 arrows (keep-still via pressure, not effects).
2. Creeper L5 primes (fuse 40t — frozen, stationary, vanilla). The **skeleton**
   is the launcher: an arrow strike on the primed creeper + motion-at-impact
   (L4 `flingCreeper`, solver in 03-*.md) arcs it toward the player's
   *predicted* position; detonates overhead → **airburst**.
3. If `cover_in_lane` bonus > 0: instead, second step detonates the cover
   block (L5 on positioned creeper at block face) → **line-clear**, then
   skeleton re-aims (L3) for a free L2 shot through the new lane.

### `zombie_skeleton_skeleton` — *Crossfire*
1. Zombie shield-front (as above). Two skeletons L3-merged to *different*
   predicted angles (±15°), looses staggered by 6t (L2 ×2, sync bonus) →
   arrow pincer at player's head level. Broken if either skeleton dies.

### `zombie_zombie` — *Anvil*
1. Both zombies L1-locked; approach staggered ~90° apart so the player is
   herded *between* them. Jump-on-demand (L4) keeps contact through rough
   terrain instead of pathing around it.
2. On reach: alternating body-blocks (L4 lane slides, ghosting lets them
   overlap freely) — each zombie interposes on the player→open-space vector;
   vanilla melee knockback does the steering, pushing the player back toward
   the other zombie. No effects, no caps.
3. Terrain hook: if `ledgeNear` or `lavaNear`, the anvil steers the player
   toward the hazard edge — knockback finishes the shove.
Broken if both lose LOS >2s.

### `spider_spider` — *Twin Wrap*
1. Both spiders L1-locked; wall-climb / jump-parkour to **opposite** orbit
   slots (180° apart, r=2).
2. Gaze-freeze is the rhythm: only one spider orbits while the player watches;
   the other advances through the freeze windows (vanilla rule exploited —
   no code fights it).
3. On adjacent: vanilla leap, alternating between spiders = staggered pressure
   the player can't watch both sides of. No effects (R3).
Broken if both lose contact >3s.

### `spider_skeleton` — *Pin & Snipe*
1. Spiders run Twin-Wrap geometry (pin) while the skeleton keeps 12–16 blocks.
2. The wrap holds the player near a fixed point → ballistic drift is tiny;
   skeleton fires L2 at predicted pos on cooldown — near-guaranteed hits
   against a wrapped target.
3. If the player breaks the wrap (leap out), spiders re-seal from new angles;
   skeleton re-takes height (L4 orbit + jump parkour).
Broken if either dies.

### `spider_creeper` — *Fuse Center*
The purest expression of the settled rules: the player is pinned, the fuse is
stationary — nobody has to move the creeper at all.
1. Spiders wrap and hold the player at fixed radius — the wrap **is** the
   anchor.
2. Creeper approaches via L1 + vanilla pathing and primes (L5, fuse 35t) at
   the wrap center — frozen, hissing. The player cannot leave the blast radius
   without leaving the wrap, and the wrap keeps pulling them back in.
3. On the panic-retreat from the hiss: spider leaps re-center the player on
   the fuse.
Broken if a spider dies pre-prime or the creeper dies pre-detonation.

### `creeper_creeper` — *Double Fuse*
Two stationary fuses, no escape side.
1. Both creepers approach from **opposite sides** (L1); each primes (L5) at
   6 blocks — fuse 40t / 50t staggered — and freezes. The player must pick a
   side to face; both tick.
2. Stagger play: as fuse A nears 10t remaining, the player commits to backing
   off A — fuse B detonates behind.
3. Zero launcher needed: neither creeper is ever moved (inert rule); the
   pincer geometry comes purely from vanilla L1 approach.
Broken if either creeper dies pre-prime.

### `zombie_skeleton_spider` — *Anvil Funnel*
1. Zombie anvil-pins the front (body-block steers toward the skeleton's lane);
   spiders take the wrap orbit slots on the flanks the zombie doesn't cover.
2. Skeleton fires **only through the funnel** — the one open lane; L2
   prediction runs on ghosting collision-free geometry (allies never occlude
   the shot line or the mob).
3. Terrain: if `coverInLane`, the skeleton holds fire and the zombie steers
   the player out from behind cover first.
Broken if zombie or skeleton dies; losing a spider degrades gracefully to
`zombie_skeleton` (regroup re-scores, 04-*.md).

### `baby_zombie` (solo) — *Raid*
1. L1 lock + sprint pressure with jump-on-demand parkour; circles hot, darts
   into melee range, backs off the counter-swing window (`harass`, 06-*.md).
2. Small hitbox = swings whiff over it; it is a *screen* that burns player
   attention and cooldowns while strats set up.
3. Jockey degrade: if a squad spider is available and riding verified
   (VERIFY #7), mounts as vanilla spider jockey; else runs solo harassment.
Broken if player >32 blocks for 20t (fast mob gives up the chase).

### `baby_zombie_spider` — *Ride & Raid*
1. Baby mounts the spider (`ride`, 06-*.md) — vanilla spider-jockey form:
   one fast, leaping assault unit that crosses terrain adults can't.
2. Jockey unit orbits/charges (spider leaps do the approach); baby's harass
   quirks keep the player's aim and swings committed to the front.
3. On adjacency: alternating spider leaps + baby darts — staggered pressure
   from a single moving target. No effects.
Broken if spider dies (baby degrades to solo `baby_zombie` raid via regroup).

### `skeleton_skeleton_creeper` — *Double Boost Bomb*
One creeper, two mid-air impulses — the boost *is* the re-aim.
1. Creeper primes (L5, fuse 50t) and freezes, stationary (inert rule).
2. **First boost**: skeleton A arrow-strikes the primed creeper
   (motion-at-impact, L4 `flingCreeper`) — launches a low arc toward the
   player's *current* predicted pos.
3. **Second boost (mid-air)**: skeleton B arrow-strikes the *flying* creeper —
   a second motion-at-impact correction retargets it onto the player's *new*
   predicted pos (in-flight re-aim). Detonates overhead → airburst that reads
   as a guided bomb.
4. Both skeletons run staggered L2 suppression volleys so the player stays
   under the bomb path.
Broken if creeper dies pre-first-strike or both skeletons die.

### `skeleton_zombie_creeper` — *Air Bomb*
Mortar lob: vertical pop, horizontal steer, overhead drop.
1. Creeper primes (L5, fuse 45t), frozen.
2. **Cannon**: zombie charges in and melee-strikes the creeper — motion-at-
   impact with high `v_y`, low `v_h` (03-*.md solver) pops it near-vertically.
3. **Steer**: skeleton arrow-strikes the rising creeper (second
   motion-at-impact) nudging it horizontally onto the player's predicted pos
   → mortar arc.
4. Detonates overhead / drops on the player → air bomb. If `coverInLane`,
   aim the mortar at the cover block instead → line-clear, then free L2 shot.
5. Skeleton keeps range pressure while the zombie re-approaches for a second
   pop if the first bomb was dodged.
Broken if creeper dies pre-detonation or zombie dies pre-pop.

### `skeleton_skeleton` — *Overwatch Rotation*
1. Both skeletons take different angles/heights around the player (L4 orbit +
   jump-parkour).
2. Alternating suppression: A fires a double-volley (high + low, L2) to keep
   the player moving; B repositions while A recovers — staggered pressure with
   no dead time.
3. Triple-volleys fire whenever the tracking window allows (03-*.md); the
   post-dodge arrow punishes the only escape the double left open.
Broken if both die or LOS lost >2s (vanilla).

### `baby_zombie_skeleton` — *Screen & Pierce*
1. Baby harass quirks (06-*.md) dart in front of the skeleton — small hitbox
   eats aim and swings.
2. Skeleton fires from behind the screen; ghosting means the shot line is
   never occluded by the baby (solver treats allies as nonexistent).
3. Double-volley the moment the player commits to the baby — the low arrow
   catches the forward dodge.
Broken if baby or skeleton dies.

### `baby_zombie_zombie` — *Pup Pack*
1. Two babies circle hot with staggered dart-ins (harass + jump-parkour).
2. Swing staggering: one commits a vanilla swing while the other recovers —
   constant melee presence, no cooldown overlap.
3. Ghosting lets them weave through each other's slots; the pair herds the
   player toward open sky or squad fire lanes.
Broken if both lose LOS >2s.

### `baby_zombie_creeper` — *Live Screen*
1. Creeper approaches via L1, primes (L5, fuse 35t), freezes — stationary
   fuse (inert rule: no launcher needed).
2. Baby harassment keeps the player *next to the fuse* — darts in, forces
   swings, occupies the space around the creeper.
3. Hiss-panic escape is met by baby speed re-occupying the gap; the fuse wins
   the waiting game.
Broken if creeper dies pre-prime or baby dies pre-detonation.

### `spider_zombie` — *Pincer*
1. Zombie anvil-pressures front (body-block steers toward open space); spider
   takes the orbit slot 120° off the push axis.
2. Player pushed toward the spider meets the leap; pushed back, meets the
   zombie. No side is neutral.
3. Terrain: if `ledgeNear`, the pincer steers the knockback off the edge.
Broken if either dies.

### `enderman_skeleton` — *Blindside Snipe*
1. Skeleton fires double-volleys from range — the **bait**: player watches and
   tracks the archer.
2. Enderman builds under the attention window (plausibility rules, 07-*.md):
   walls off flanks / seals the retreat cell behind the player.
3. New geometry: skeleton re-takes an angle the wall didn't allow before
   (L4 + jump-parkour) and triple-volleys the re-exposed player.
Broken if enderman is looked at >1s mid-build, or skeleton dies.

### `enderman_creeper` — *Sealed Room*
1. Creeper approaches, primes (L5, fuse 45t), freezes — stationary fuse
   (inert rule: the box replaces the launcher entirely).
2. Enderman boxes **around player + fuse** (07-*.md pattern by terrain):
   walls contain the blast and deny every escape cell.
3. The player mines toward exits that are walls; the room closes on the hiss.
   Spectacle: an ordinary-looking box that buries the explosion.
Broken if enderman dies pre-seal or creeper dies pre-detonation; mined-through
fallback → regroup (07 failure modes).

### `enderman_zombie` — *Tomb*
1. Zombie anvil-pressures the player toward a natural wall/cliff.
2. Enderman (unobserved windows) seals the remaining exit cells against that
   wall — wall + build = no exits but one.
3. The open seam faces where the zombie's knockback pushes: the tomb has one
   door, and the door is a fist.
4. `lavaNear`/`ledgeNear` beyond the seam → terrain bonus steers the herd
   outward.
Broken if enderman dies or suspension >5s (07-*.md).

### `zombie_zombie_skeleton_skeleton_creeper` — *Anvil Storm* (5-mob)
1. Double anvil: two zombies alternate body-blocks, steering the player into
   the funnel mouth.
2. Two skeletons take funnel angles — crossfire (as `zombie_skeleton_skeleton`)
   with double-volleys; triple on long windows.
3. Creeper primes and freezes at the funnel mouth — the stationary fuse *is*
   the funnel's closing wall; the only open lane is through the blast radius.
4. Finisher: a surviving zombie melee-strikes the frozen creeper
   (`launch`, motion-at-impact) — anvil closes with a bang.
Broken if both skeletons die or both zombies die (regroup → next-best).

### `spider_zombie_skeleton_skeleton_creeper` — *Full Web* (5-mob)
1. Spiders take wrap orbit slots around the player; zombie anvil-pins the
   front gap.
2. Two skeletons fire through the web's open lane (ghosting geometry) —
   high + low volleys down the corridor.
3. Creeper primes and freezes at the wrap center — fuse-center pattern at
   scale (as `spider_creeper`): the player can't leave the blast radius
   without leaving the wrap, and the wrap re-centers them.
4. Breaks degrade, never deadlock: a spider dies → its slot re-seals;
   skeleton loss → regroup scores `zombie_spider`-family strats.
Broken if zombie or creeper dies pre-phase-3.

### `zombie_skeleton_creeper` — *Siege Trio*
1. Zombie anvil-pins: body-blocks steer the player away from open space and
   toward the skeleton's lane.
2. Skeleton suppresses with double-volleys (high + low) down that lane —
   ghosting keeps the zombie out of the shot math.
3. Creeper primes and freezes; terrain picks the finisher — `lavaNear`/
   `ledgeNear` → trapdoor under the player's feet, else the zombie
   melee-strikes the frozen creeper (`launch`, motion-at-impact) while the
   skeleton's volley pins the player beside it.
Broken if zombie or skeleton dies pre-finisher; creeper loss → regroup scores
`zombie_skeleton`.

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