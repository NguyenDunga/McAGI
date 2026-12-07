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

## `skeleton.ts` — Range/Anchor
- `roles: ['range']`
- `keepRange(dist)`: orbit-strafe at target radius; `backpedal()` impulse when
  too close; `takeHeight()` prefers y+2 edge (path helper: find nearest step).
- `aimShot(player, offsetDeg)`: L3 rotate-merge (with human error ~±1.5° at
  tiers 1–2, 0° at 4–5), then L2 on next pass. All ballistic math in
  `primitives/arrow.ts`.
- `crossfire(partner)`: stagger offset ticks for volley sync (04-*.md sync bonus).

## `creeper.ts` — Demo
- `roles: ['demo']`
- `prime(fuseTicks)`: L5. `flingTo(target, fuse)`: L4 solver.
- `charge()`: L5 `powered` (tier ≥4 gate).
- Quirk `hesitation`: at tier ≤2, 20% chance to skip a fling (re-plan) — makes
  low tiers feel "learnable" without fairness code.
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

Brain resolves a mob's behavior by entity type at lock time; no dynamic
dispatch tables beyond this list.