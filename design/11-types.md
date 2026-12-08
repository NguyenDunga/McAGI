# 11 — Shared Types & Naming Canon

⭐ Single owner of every type that crosses a module boundary. If two folders use
a type, its canonical shape lives here — implementation files (`state.ts`,
`strat/_types.ts`, `mobs/_types.ts`, `movement/_types.ts`, `adaptation/_types.ts`)
are the *code* of this spec, declared in the dependency-legal location (11 §"Placement").

## Identity & vectors

```ts
type Uuid = string;                       // entity UUID as KubeJS exposes it
interface Vec3 { x: number; y: number; z: number }   // plain object — NEVER a Java class
```

- Plain `Vec3` everywhere in logic; conversion to/from Java vector classes happens
  at the primitive boundary only (`primitives/*`), so solvers stay pure/testable.

## Roles

```ts
type Role = 'shield' | 'range' | 'demo' | 'flank' | 'utility';
```

- **Exactly five assignable slots** — the values a strat's `required` list may
  contain and a `MobState.role` may hold. Nothing else is a role.
- `'any'` is a **preference sentinel**, legal only inside `MobBehavior.roles`
  ("will claim any unfilled slot"). It is never assignable and never appears in a
  strat's `required`.
- **"Raider" is a profile name, not a role** — the baby-zombie profile
  (`zombie.ts`, 06-*.md) claims role `flank` (or `shield` degraded). The word
  describes behavior, never appears in the type system.
- Claim order at commit (04-*.md): zombie→shield · baby zombie→flank ·
  skeleton→range · creeper→demo · spider→flank · enderman→utility; ties
  nearest-first; `'any'` holders claim last.

## Engagement types (19 — multiplayer)

```ts
type Assignment = Map<Uuid /* mob */, Uuid /* pinned player */>;  // SquadState.assignments
```

- `MobState.assignee: Uuid | null` — the player this mob is pinned to by the
  engagement map; `null` = acting on the squad focus.
- `SquadState.target` **is** the focus (canonical name stays `target` — every
  doc and step uses it); `SquadState.group: Uuid[]` snapshots the engagement
  group, focus first.
- `PlayerState.group: number` — cluster id from rescan-time clustering;
  `-1` = unclustered (dead/left; pruned next pass).
- `StepCtx` additions: `group: PlayerState[]` (focus first) and
  `assigneeFor(mob: MobState): PlayerState` — steps read pins through these,
  never re-derive the map. `StepCtx.target` remains the focus.
- Placement: all engagement fields live in `state.ts` (bottom data layer);
  the map-deal algorithm lives in `brain.ts` (04).

## Tech keys (cooldown contract)

```ts
// MobState.techCd: Map<TechKey, number>  — keys from ONE exported const list
type TechKey =
  | 'volley' | 'fling' | 'prime' | 'charge'
  | 'laneSlide' | 'dartIn' | 'dartOut' | 'peek'
  | 'wallClimb' | 'vault' | 'stairHop' | 'scramble'
  | 'coverAssist' | 'ride' | 'harass';
```

- Convention: **camelCase, one key per choreographed tech**, owned by the tech's
  implementing module. Adding a tech = adding a key here + declaring its base
  cooldown next to its implementation.
- All gates read the same way: ready ⇔ `techCd.get(k) ?? 0 <= 0`; consume sets
  `base × config.cooldownMult`. No primitive owns cooldown math (03 shared contract).

## StepDef & the runner contract

```ts
interface StepDef {
  name: string;                            // unique within the strat (telemetry/debug)
  required: Role[];                        // roles this step acts on (⊆ strat.required)
  policies?: Partial<Record<Role, PathPolicy>>;  // per-role movement policy (09-*.md)
  timeoutMult?: number;                    // default 1 → 60 × cooldownMult × mult
  onEnter?(ctx: StepCtx): void;            // once, before first run (policies, L1 locks)
  run(ctx: StepCtx): boolean;              // per brain phase; true = completion met
  isBroken(ctx: StepCtx): boolean;         // checked before run; true → break → regroup
  onExit?(ctx: StepCtx): void;             // once on advance/break (policy restore, busy release)
}

interface StepCtx {
  squad: SquadState;                       // live squad (target, step, bonus, playerBonus)
  stepIndex: number;
  tick: number;                            // server tick counter (read-only)
  member(role: Role): MobState | null;     // bound actor for this step's slot, or null
  members(role: Role): MobState[];         // all actors claiming a role (e.g. 2 skeletons)
  target: PlayerState;                     // squad target with velocity + tags
  terrain: TerrainBonus;                   // cached — never rescan in a step (law)
}
```

- `onEnter`/`onExit` are new canon (this doc): they exist so **path-policy
  apply/restore is step-scoped and exception-safe** (12-*.md, 14-*.md). A step
  that sets a policy in `run()` is a spec violation.
- Runtime semantics (lifecycle, ordering, budgets): `12-step-runner.md`.

## Mob-layer types

```ts
interface MobBehavior {
  type: string;                            // 'minecraft:zombie' etc.
  roles: Role[] | (Role | 'any')[];        // preference order when claiming slots
  profile?: string;                        // variant profile name ('raider'), docs only
  onLock(m: MobCtx): void;                 // once when squad commits & role assigned
  onStep(m: MobCtx, step: StepDef): void;  // per brain-phase choreography
  quirks?: Quirk[];                        // passive reactions (peel, intercept, hesitation)
}

interface MobCtx {                         // the ONLY surface strats touch a mob through
  state: MobState;                         // uid, variant, role, techCd, busy
  entity: ServerEntity;                    // via cached ref — never re-lookup
  pos: Vec3;                               // snapshot for math
}

interface Quirk {
  name: string;
  active(m: MobCtx, squad: SquadState): boolean;  // pure trigger check
  react(m: MobCtx, squad: SquadState): void;      // bodies stay in the owning mob file
}
```

## Strat-layer types

```ts
interface StratDef {
  key: string;                             // registry + kill-switch key
  required: Role[];                        // ordered; missing → not a candidate (04)
  baseWeight: number;                      // scoring input (effective weight: 13-*.md)
  steps: StepDef[];
  flags: keyof Config['strats'];
}
```

## Naming conventions

| Thing | Rule | Example |
|---|---|---|
| Strat key | composition key, front-line role first | `zombie_skeleton_creeper` |
| Strat file | same as key | `strat/zombie_skeleton_creeper.ts` + same-named `.md` |
| Tech key | camelCase verb, per tech | `laneSlide`, `coverAssist` |
| Trace lines | `[mcagi] <tick> <module> <mob-uid> <tech> …` (13-*.md) | |
| Config knobs | camelCase, no abbreviations except `t` suffixes for ticks | `rescoreInterval`, `peekWindow` |
| Registry order | registry array index = scoring tie-break (highest wins) — append-only, never reorder | |

## Placement (dependency-legal homes)

| Type group | Declared in | Imported by |
|---|---|---|
| `Uuid`, `Vec3`, `Role`, `TechKey`, `MobState`, `SquadState`, `PlayerState`, bonuses, engagement fields (19) | `state.ts` | everyone (bottom data layer) |
| `PathPolicy`, `MovementIntent`, probe types | `movement/_types.ts` | movement, strat, mobs |
| `StratDef`, `StepDef`, `StepCtx` | `strat/_types.ts` | strat, brain, mobs, runner |
| `MobBehavior`, `MobCtx`, `Quirk` | `mobs/_types.ts` | mobs, brain |
| `Tag`, `TagEvent`, `PlayerBonus` | `adaptation/_types.ts` | adaptation, state-adjacent caches, brain |

No cycles: `state.ts` imports nothing from the brain layers; this doc must be
editable without touching dependency rules (01-*.md).
