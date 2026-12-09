# 06 — Mob Behavior Modules (`src/mobs/*.ts`)

Each mob = one self-contained file (OUTLINE §10.1): choreography helpers the
strat scripts call, plus per-mob reaction quirks. Mobs never import each other.

Shared shape (`mobs/_types.ts`):

```ts
interface MobBehavior {
  type: string;                       // 'minecraft:zombie' etc.
  roles: Role[];                      // preference order when claiming slots
  onLock(m: MobCtx): void;            // called once when squad commits & role assigned
  onStep(m: MobCtx, step: StepDef): void;  // per brain-phase choreography
  quirks?: Quirk[];                   // passive reactions (peel, intercept)
}
```

`MobCtx` = typed wrapper over the mob's scores/tags/position.

Shared capabilities (all mobs, via L4):
- `jumpOnDemand()` — vertical impulse for parkour (vault obstacles, stair-hop,
  chase climbers); replaces pathing-around-terrain detours in choreography.
- **Ghosting** — squad-affiliated mobs don't push or get pushed by teammates
  (03-*.md shared contract), so lane/orbit/crossfire geometry is computed
  collision-free.
- Creepers are the exception to *all* movement tech: inert ammunition
  (03-*.md L5); only launcher mobs move them, via strikes.

---

## `zombie.ts` — Shield
- `roles: ['shield','any']`
- `laneBlock(player, ally)`: computes point on segment player→ally at
  `t = clamp(dist(ally)/ (dist(player)+dist(ally)))`, returns L4 velocity
  target. Slide speed cap `max_nudge_speed`.
- `interceptArrow()`: rare quirk — when an L2 arrow is in flight at zombie's
  lane (computed in TS from arrow summon log), L4 lateral shift 0.5 blocks to
  eat it (blocks are vanilla; arrows hit mobs).
- On command (L1): vanilla swing does damage; module only ensures *facing*
  (L3 toward player's velocity vector) so hits land with style.
- `launch(creeper, targetPos, fuseTicks)`: zombie-as-launcher — strikes the
  primed creeper; motion-at-impact via L4 `flingCreeper` (reads as vanilla
  knockback launch, 03-*.md). Also benefits from blast boost: times its approach
  so the explosion's knockback repositions it back into the player.

## `skeleton.ts` — Range/Anchor
- `roles: ['range']`
- `keepRange(dist)`: orbit-strafe at target radius; `backpedal()` impulse when
  too close; `takeHeight()` prefers y+2 edge (path helper: find nearest step).
- `aimShot(player, offsetDeg)`: L3 rotate-merge (with human error ~±1.5° at
  tiers 1–2, 0° at 4–5), then L2 on next pass. All ballistic math in
  `primitives/arrow.ts`.
- `crossfire(partner)`: stagger offset ticks for volley sync (04-*.md sync bonus).
- `doubleVolley(target)`: standard attack pattern — a **burst** of two arrows
  to the same predicted point (L2 `volleyPlan`): one at a time per draw cycle,
  low arc then high, arrivals one i-frame window apart (each lands as the
  previous damage registers) and beat 2 aimed through beat 1's expected
  knockback; successive damage pressure on every cooldown.
- `tripleVolley(target)`: fires only when the continuous tracking window ≥
  `config.predictWindow` (02/03-*.md); adds the post-dodge arrow as the
  burst's third beat. Otherwise falls back to double — never fires blind.
- `arrowLaunch(creeper, targetPos, fuseTicks)`: skeleton-as-launcher — arrow
  strike on a primed creeper + motion-at-impact (L4 `flingCreeper`) arcs it
  (airburst strats, 05-*.md).

## `creeper.ts` — Demo
- `roles: ['demo']`
- `prime(fuseTicks)`: L5.
- `charge()`: L5 `powered` (tier ≥4 gate).
- **Inert ammunition:** the creeper module has **zero movement API** — it
  never walks, jumps, or flings itself; stationary from prime → explode
  (vanilla). Flinging is a *launcher mob's* job (zombie `launch` / skeleton
  `arrowLaunch`, above) — strike + motion-at-impact.
- Quirk `hesitation`: at tier ≤2, 20% chance the squad re-plans a pending
  fling before the launcher strikes — makes low tiers feel "learnable" without
  fairness code.
- Never self-detonates unless cornered fallback (05-*.md `creeper` solo).

## `spider.ts` — Flanker/Wrapper
- `roles: ['flank']`
- `gazeLurk()`: no-op by design — vanilla spider already freezes when watched;
  module only avoids *fighting* that (never L4-pushes while watched: check via
  player rotation dot product to spider direction).
- `orbitSlot(n, total)`: assigns angular slot in wrap geometry; L4 tangential
  velocity to hold slot at r=2.
- `wallClimb()`: vanilla climb is used as-is; module validates perch/face
  candidates within 8 blocks before committing L1 re-lock.

## `enderman.ts` — Utility/Builder
- `roles: ['utility']`
- Boxing + builder-route logic lives in `07-enderman-boxing.md`; this module
  exposes `boxPlan(player, terrain)` and `routePlan(from, to)` returning
  step lists the strat runner consumes.
- Deterrence respected: if player's crosshair vector intersects enderman
  (dot > 0.95 within 16), module suspends placement steps (vanilla look rule).

---

## Registry (`mobs/index.ts`)

```ts
export const behaviors: MobBehavior[] = [zombie, skeleton, creeper, spider, enderman];
```

Brain resolves a mob's behavior by entity type **and variant key** at lock time
(`MobState.variant`, 02-*.md — e.g. zombie with `IsBaby` → `zombie.ts` baby
profile); no dynamic dispatch tables beyond this list.

---

## Variants (same entity, own profile)

A **variant** = same vanilla entity type with a distinguishing flag (`IsBaby`).
Variants live *inside* their mob's file as separate profiles — the one-file-per-
mob rule holds (a variant never imports another mob file; profiles share the
file's helpers). The brain reads the flag at join and never mutates it (R1/R3:
no spawning, no converting, no stat changes — the pack activates only on baby
mobs that occur **naturally**: drowned conversion, jockey spawns, spawners).

## `zombie.ts` baby profile — *Raider*
- `roles: ['flank','shield','any']` — flanks ahead of adult zombies; a baby in
  a shield slot is accepted (degrades: small hitbox makes lane-blocks weak).
- **Why it's its own thing:** baby zombies are fast with a small hitbox —
  vanilla swats whiff over them, shot lines pass under their shoulders, and
  they re-acquire targets quicker than adults. All of that is *existing stats*,
  exploited by positioning, never modified.
- `harass(player)`: L1 lock + sprint-in (vanilla speed carries it; jump-on-demand
  for parkour chases). Darts into melee range, lets one vanilla swing land,
  then L4 backs off the counter-swing window — a screen that burns player
  attention and cooldowns while adults/skeletons set up. Never body-blocks a
  lane as primary (hitbox too small to intercept reliably).
- `decoy()` quirk: while executing, the baby's jittery orbit (L4, ghosting lets
  it weave *through* ally slots) makes it a moving dodge-target the player's
  aim tracks — freeing ranged allies' shots.
- `ride(spiders)`: jockey interaction — if a squad spider is available and
  interop `startRiding` is verified (M0 VERIFY #7), the baby mounts as a
  **vanilla spider jockey**: a fast, leaping assault unit that crosses rough
  terrain and closes gaps adults can't. Suspended if the spider dies.
  No effects, no custom entity — a vanilla spawn form, forced.