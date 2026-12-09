# harness — Test Fixtures & Mock World

The shared foundation every suite builds on. **No game imports, ever** (tests
README rule): the harness fakes the minimal surface the pure logic touches, so
vitest runs without Minecraft.

## What is fake, what is real

| Layer | Test posture |
|---|---|
| Solvers (`solveBallistics`, fling), scoring, tag decay, plausibility rules, drift-cancel math | **real code, pure inputs** — the actual functions under test |
| `ServerEntity`, level, block world | **mock** — `MockEntity` with position/velocity/health; `MockLevel` with a `Map<"x,y,z", BlockId>` for probe answers |
| Clock | **mock** — `stepClock(n)` advances a tick counter; timers are fed explicit ticks, never `Date.now()` |
| RNG | **injected** — suites pass a seeded RNG where they assert on jitter; `mulberry32` fixture |

## Fixtures (one per planned `tests/*.test.ts`)

- `makeMob(type, variant?, opts?) → MobState` — uid assignment, empty `techCd`,
  `busy=false`, squad -1.
- `makeSquad(mobs[], target) → SquadState` — leader = lowest uid, bindings per
  role-preference (04), empty bonus caches.
- `makePlayer(opts?) → PlayerState` — velocity, held item, tag map.
- `mockLevel(blocks[]) → MockLevel` — sparse block map; `blockAt` returns
  `unknown` for misses (probe-failure posture, 14-*.md).
- `flightTelemetry() → FlightSample[]` — loads `tests/fixtures/arrow-flight.json`
  (produced by VERIFY #4; until then, a committed synthetic sample that M0
  replaces — the fit test is *shape*-locked now, constants-locked after).
- `runPhases(squad, n)` — drives the runner loop (12-*.md lifecycle) against
  mock members for `isBroken`/`run`/`timeout` assertions.

## Rules

1. Suites import **only** pure modules: solvers, scoring, tag math, plausibility,
   drift-cancel, runner-loop logic over mock state.
2. No suite asserts on Java interop behavior — that lives in the arena
   (`dev-instance/`) and the VERIFY checklist.
3. Fixtures are deterministic by default; randomness is an explicit argument.
4. A fixture change that breaks a suite's intent is a spec conversation first
   (the fixture encodes the spec, 11/12-*.md).

## M3 additions

- `spyOps()` records the L5 ops (`prime`/`defuse`/`charge`) **and an
  interleaved `order` log** across all ops — ordering locks (prime-after-
  anchor, VERIFY #3) assert against `order`.
- `fakeProbe(map?, fallback?)` — counting `TerrainProbe` over a sparse
  `"x,y,z"` map; `calls` is the design/08 budget assertion; `fallback`
  answers unmapped cells (budget-maximal maps). Lands with terrain WP2.
