# CONVENTIONS.md — Writing Conventions

How every `.ts` file, type module, and test in this repo is written. Specs own
_what_; this doc owns _how files look_. Disputes resolve upward to `design/`,
never sideways.

## Source files (`kubejs/**/*.ts`)

- **One module, one job** — the same-named `.md` (e.g. `state.md` beside
  `state.ts`) is the spec of what the file must do; update it in the same
  change when the file's contract changes.
- **Size limits are law:** file ≤ 120 lines, function ≤ 60 lines, enforced by
  `scripts/check-limits.mjs` on `npm run build` / `dev`. Split the file
  (sub-folder, same dependency direction) before reaching for
  `// @lint-ignore max-lines` — the opt-out needs a reason in the comment.
- **Purity shape:** only `main.ts` (and future `commands.ts`) import KubeJS /
  game APIs. Everything else is plain TS over injected state, so vitest runs
  without a server. Violating this makes a file untestable — that is the bug.
- **Dependency rules** (`design/01`): `state.ts` imports nothing from layers
  above; no cycles. `strat/*` and `mobs/*` never import each other — **M2 clarification:** strats
may import *pure helpers* from `mobs/*` (no cycle; the runner-era rule in
`mobs/README.md` sharpens this later); mob↔mob and strat↔strat stay forbidden.
- **Vec3 law:** plain `{x,y,z}` objects in all logic; conversion to Java
  vectors happens only at the primitive boundary.
- **No terrain/entity re-lookups in steps** — read the squad's cached
  `TerrainBonus`; entity refs are cached at join, never re-queried by id.
- **Fail-open everywhere** (`design/14`): step calls guarded, timeouts on
  every phase, `enabled=false` is a clean sweep — never a crash, never a
  deadlock.
- Style: prettier defaults from `.prettierrc.json` (4-space, double quotes,
  100 cols). Naming per `design/11` table (camelCase knobs, composition keys,
  `TechKey` camelCase verbs).

## Type modules (`_types.ts` / state layer)

- **`design/11-types.md` is the canon.** If two folders use a type, its
  canonical shape lives in 11 and is _declared_ in the dependency-legal home
  from 11 §Placement:
    | Types                                                                               | Declared in            |
    | ----------------------------------------------------------------------------------- | ---------------------- |
    | `Uuid`, `Vec3`, `Role`, `TechKey`, `MobState`, `SquadState`, `PlayerState`, bonuses | `state.ts`             |
    | `StratDef`, `StepDef`, `StepCtx`                                                    | `strat/_types.ts`      |
    | `MobBehavior`, `MobCtx`, `Quirk`                                                    | `mobs/_types.ts`       |
    | `PathPolicy`, `MovementIntent`                                                      | `movement/_types.ts`   |
    | `Tag`, `TagEvent`, `PlayerBonus`                                                    | `adaptation/_types.ts` |
- Type files carry **no logic** — declarations and doc comments only.
- A type crosses a module boundary ⇒ it lives in its Placement home, imported
  as `import type { … } from "../…js"`. Never re-declare a canon type locally.
- Adding a tech = adding a `TechKey` in `state.ts` + declaring its base
  cooldown next to the implementation. Never a stringly-typed cooldown.
- ESM specifiers use the `.js` extension (`nodenext` resolution) even for
  `.ts` sources.

## Test files (`*.test.ts` — beside the code)

- **Suites live in their module folder:** `kubejs/server_scripts/mcagi/
<module>/<module>.test.ts`. The case list is `<module>.test.md` in the same
  folder; every case in the doc maps 1:1 to an `it(...)`. A doc case with no
  test is a gap — write the test or strike the case in the doc.
- **No game imports, ever** (`tests/README.md`): suites import pure modules +
  the shared harness only. If a test needs the game, it belongs in the arena
  (`dev-instance/`) — see `main/main.test.md`.
- **Fixtures come from the shared harness** (`tests/harness.ts`:
  `makeMob` / `makeSquad` / `makePlayer` / `runPhases` / `spyStep` /
  `stepClock` / `mulberry32`). No bespoke fixture factories inside a suite.
- **Deterministic by default:** explicit tick counters via `stepClock`, never
  `Date.now()`; randomness only via injected seeded `mulberry32`.
- **Isolation:** every test starts from `resetAll()` (state `reset()` +
  `resetConfig()`).
- Registry injection (throwaway strats) uses the cast-and-pop pattern from
  `brain/brain.test.ts` — never mutate prod registry semantics for tests.
- `npm test` discovers suites in both `tests/` and `kubejs/` (see
  `vitest.config.ts`).

## Plan docs (module folders)

- **A module folder is self-contained:** spec `.md` + `<module>.plan.md` +
  `<module>.test.md` + `<module>.ts` + `<module>.test.ts`, all together
  (`plans/<M>/README.md` is the milestone index only — no pairs live there).
- A plan is **done** when: every acceptance checkbox ticked, suite green,
  `npm run build` clean, and the module spec `.md` updated if the contract
  moved.
- Milestone gates live in `plans/<M>/README.md`; results append there.

## Every change ships through

```
npm run build   # check-limits (120/60) + tsgo --noEmit
npm test        # vitest, pure logic only
```

Milestone close additionally requires an arena run and a decision-log line in
`OUTLINE.md` if anything settled changed (`design/08`).
