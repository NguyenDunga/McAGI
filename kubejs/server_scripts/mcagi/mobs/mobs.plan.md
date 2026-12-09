# mobs.plan.md — mob behaviors for M2 (WP3)

**Specs:** `mobs/README.md`, `mobs/_types.md`, `mobs/zombie.md`,
`skeleton.md`, `design/06`, `design/11` (MobBehavior canon). **Depends on:**
WP1 (primitives). **Blocks:** WP4 (strats).

## File split

```
mobs/
  _types.ts     — MobBehavior, MobCtx, Quirk (types only, design/11 shape)
  zombie.ts     — shield: lane geometry + slide; behavior stub
  skeleton.ts   — range: keep-range controller + crossfire stagger
  index.ts      — BEHAVIORS registry (append-only)
```

`creeper.ts` / `spider.ts` / `enderman.ts` are **M3/M4** — not created here.
Mobs never import each other; both files import `primitives/*` + `state` only.
Strats may import these **pure helpers** (M2 clarification — no cycle; see
`plans/M2/README.md`).

## Purity law

Identical to primitives: pure planners. `MobCtx` in M2 is
`{ state: MobState; pos: Vec3 }` — the design-11 `entity` field is
satisfied *through* `state.entity` (opaque ref, resolved only by `main.ts`);
no separate entity surface here keeps the folder headless-testable.

## `_types.ts` — the canon, declared

```ts
interface MobBehavior {
    type: string;                    // state-side mob type: 'zombie' | 'skeleton'
    roles: (Role | "any")[];         // preference order when claiming slots
    profile?: string;                // variant profile name (docs only)
    onLock?(m: MobCtx): void;        // once when squad commits & role assigned
    onStep?(m: MobCtx, step: StepDef): void;
    quirks?: Quirk[];
}
interface MobCtx { state: MobState; pos: Vec3 }
interface Quirk { name: string; active(m: MobCtx, squad: SquadState): boolean;
                  react(m: MobCtx, squad: SquadState): void }
```

Quirks (peek, intercept, hesitation) are **adaptation-layer (M5)** — the
interface exists, no M2 mob declares one.

## `zombie.ts` — shield helpers (pure geometry)

- `laneBlockPoint(playerPos, allyPos, t = 0.5): Vec3` — point on the
  player→ranged-ally segment; the shot line the zombie body-blocks
  (mobs/zombie.md `laneBlock`). `t` < 0.5 biases toward the player (the
  zombie_skeleton strat uses `t = 0.35` — interpose near the player side).
- `slideVel(from, point, maxSpeed): Vec3` — direction toward the point at
  `min(maxSpeed, dist)` — an L4 nudge plan, clamped by the caller's
  `config.maxNudgeSpeed` (cosmetic-movement law).
- `facingAngles(from, playerPos)` — re-export of `rotation.lookAngles`
  (the "facing guarantee": L1 does damage, the module only sells the aim).
- `zombieBehavior: MobBehavior` — `type: "zombie"`,
  `roles: ["shield", "any"]`; `onLock`/`onStep` empty in M2 (strats drive
  the ops; the behavior object exists so the registry shape is real).
- Baby raider profile — **M4** (roles/harass/ride per mobs/README.md).

## `skeleton.ts` — range helpers

- Constants: `KEEP_RANGE = 12`, `BACKPEDAL_DIST = 7` (05 `skeleton`: keep
  10–14, backpedal < 7).
- `rangeMode(mobPos, targetPos): "backpedal" | "orbit" | "hold"` —
  `< BACKPEDAL_DIST` ⇒ backpedal; `> KEEP_RANGE + 2` ⇒ close in (orbit mode
  covers it — tangential vel carries radial drift); else orbit.
- `rangeVel(mobPos, targetPos, omega, maxSpeed)` — the M2 keep-range
  controller: backpedal impulse under 7, else `strafeOrbitVel` clamped to
  `maxNudgeSpeed`. Returns the L4 plan; ops execution stays with the caller.
- `crossfireOffset(index: number): number` — stagger ticks for volley sync
  with a second skeleton (`index × 6`, 05 `zombie_skeleton_skeleton`).
  Unused by M2 strats (no 2-skeleton key yet) — lands tested for M4.
- `volleyPlan(skel, targetPos, targetVel, cfgNumbers)` — the shared volley
  brain both `skeleton` and `zombie_skeleton` strats call: eye-height origin
  (`pos.y + 1.4`), `predictPos` lead, `burstPlan` solve (double by default —
  **burst fire**: one arrow per attack cycle, arrivals one i-frame window
  apart, beat 2 aimed through beat 1's expected knockback via the player's
  `knockbackRes`), triple gate via `tripleConfidence(tracked, predictWindow)`
  (M2: tracked = 0 ⇒ double), `volley` tech-cd check + consume
  (`40 × cooldownMult`). Owns the **in-flight burst state** (module Map keyed
  by mob uid): each brain phase fires the arrows whose `fireAt` is due via the
  caller's ops; a completed or broken burst clears the entry (break drops
  remaining arrows — staggered singles are the named fallback, 18 §2). Returns
  the due shot + look angle, or `null`. Never fires blind.
- `skeletonBehavior: MobBehavior` — `type: "skeleton"`, `roles: ["range"]`.

## `index.ts` — registry

```ts
export const BEHAVIORS: readonly MobBehavior[] = [zombieBehavior, skeletonBehavior];
export function behaviorFor(type: string): MobBehavior | null
```

Append-only (same tie-break discipline as the strat registry); brain resolves
by `MobState.type` + `variant` at lock time (variant profiles join the list
when they land, M4).

## Acceptance

- [ ] Size rule green; zero KubeJS imports; mobs never import each other.
- [ ] `volleyPlan` is the single volley brain — both strats share it;
      burst state lives only here (reviewer can't find volley math anywhere else).
- [ ] Registry shape real: `behaviorFor("zombie")` round-trips; unknown ⇒ null.

---

# M3 section — creeper behavior (WP3)

**Specs:** `mobs/creeper.md`, `design/06`, `design/03` L4/L5. **Depends on:**
M3 WP1 (fuse seam). Appends to `BEHAVIORS` — append-only contract.

## `mobs/creeper.ts`

- `creeperBehavior: MobBehavior` — `type: "creeper"`, `roles: ["demo"]`.
  No `onLock`/`onStep` in M3 (strats drive the ops; registry shape is real).
- **Inert law by construction:** the file imports nothing from
  `primitives/motion.js` and exports no velocity helpers — a creeper motion
  API here would violate 03 L4's creeper exemption. Enforced by grep at
  review *and* by a source-level test (`mobs.test.md` M3).
- `hesitationRoll(tier, roll): boolean` — pure predicate for the tier ≤2,
  20% pending-fling re-plan (creeper.md quirk). The `Quirk` wiring itself is
  M5 (adaptation); M3 lands predicate + registry entry only.
- **`busy` in flight** is launcher-side choreography, not mob-side: the
  striking strat sets `busy = true` at strike; landing/explosion clears it
  (main.ts/arena wiring). Pure layer's only stake: a fling is never applied
  to a creeper another launcher already has in flight (WP4 strat guard).

## Acceptance (M3)

- [ ] `behaviorFor("creeper")` round-trips with `roles: ["demo"]`.
- [ ] No motion imports in creeper.ts (grep + structural test).
- [ ] Size rule green; mobs never import each other.