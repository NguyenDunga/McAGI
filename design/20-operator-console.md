# 20 — In-Game Operator Console (`/mcagi`)

The operator console **lives inside the game**: anyone who can join the
server and type can run, test, and debug the whole mod — no external CLI,
no mineflayer bot, no terminal knowledge required. Every capability the
retired `mcagi` CLI had (spawn macros, arena prep, scenario verify walks,
help/onboarding, error tail) is now a `/mcagi` subcommand served by the
pack itself.

Status: CLI-M1/M2 capabilities landed in-game (this doc replaces
`20-cli.md`, retired with `tools/cli/` deleted). Owner of: the operator
console surface. Brain code untouched — the console is an observer and a
test harness, never a brain participant.

## 1. Purpose & non-goals

**Purpose.** Every acceptance gate in `08-perf-testing.md` and
`MILESTONES.md` must cost zero tooling knowledge: boot the server, join,
`/mcagi help`, and the mod teaches itself — vocabulary, arena macros,
automated verify walks, and fail-open error inspection, all in chat.

**Non-goals.**

- Not a player-facing gameplay tool. It is dev/ops-only; nothing in the
  brain depends on it. The spawn/prep/effect macros are test-harness verbs
  (the same ones the CLI used) — the brain-only doctrine (never mob
  stats/effects/inventory) is untouched.
- Not a second config surface. `/mcagi` stays the only config UX; the
  console **is** that surface now, not a client of it.
- No game logic in the console modules. `devops/` is pure TS (plans,
  engine, pages) tested by vitest; only `main/chat.ts` touches the game.
- No persistence of its own. The capture bus is in-memory; a restart is
  the reset. The server is the source of truth.

## 2. Transport — none needed

The retired CLI's whole transport stack (mineflayer bot, stdin console,
payload-channel registration, RCON rejection) existed to reach the server
from _outside_. In-game, the operator **is** the player source:

| CLI era                                     | In-game era                                                                               |
| ------------------------------------------- | ----------------------------------------------------------------------------------------- |
| bot joins as fake player, OPed via ops.json | the operator is a real (OPed) player — `PlayerEvents` are real by definition              |
| console source for world control            | `Server.runCommand` from `main/chat.ts`, fail-open                                        |
| chat capture via `messagestr` packets       | the capture bus (`devops/capture.ts`) — every reply line is recorded where it is produced |
| `mcagi tail --errors` on log files          | `/mcagi errors [n]` — the fail-open ring buffer, in chat                                  |

Server logs (`logs/latest.log`) still exist for anything the console can't
see, but the debug loop never _requires_ leaving the game.

## 3. Command surface

```
/mcagi help [topic]        ← the mod explained: overview + 11 topic pages
/mcagi tier <1-5>          ← difficulty preset          (02 §Commands)
/mcagi config <k> <v>      ← any knob, typed+validated  (02 §Commands)
/mcagi strat <key> on|off  ← kill switch                (02 §Commands)
/mcagi dump                ← live config + squad states (02 §Commands)
/mcagi reload · schema     ← no-op parity · capability list
/mcagi spawn <mob> [n]     ← summon n at the caller (1–32, 5 hostile types)
/mcagi prep                ← night · no natural spawns · resistance V 5m
/mcagi clear               ← kill leftover hostiles (worlds persist)
/mcagi scenarios           ← list shipped walks
/mcagi run <scenario>      ← broadcast timeline walk (every step echoed)
/mcagi verify <scenario>   ← walk + checks → PASS/FAIL report in chat
/mcagi errors [n]          ← last n fail-open errors (default 10)
```

`/mcagi schema` still prints the machine-readable capability list
(`subs:`/`tiers:`/`keys:`/`strats:`, chunked ≤240 chars) — now the drift
contract for the help pages instead of an external autocompleter. Format
locked by `main/commands.test.ts` + `devops/help.test.ts`.

Player-scoped subs (`spawn`/`prep`/`run`/`verify`) refuse a console source
with a usage line — `{player}` macros need a real player to stand near.

## 4. Help & onboarding — the mod, explained to a stranger

`/mcagi help` is the built-in explainer: it teaches the mod model (squad →
brain → strat → commit loop), the command vocabulary, and the first four
commands to try. Pages are curated prose in `devops/helpPagesCore.ts` +
`devops/helpPagesOps.ts`, written from `GLOSSARY.md` + design docs — the
console never invents definitions at runtime.

- Topics: `overview`, `squad`, `strat`, `tier`, `config`, `killswitch`,
  `phases`, `telemetry`, `ops`, `verify`, `scenario`, `errors`.
- Page shape is fixed: _what it is → why it exists → a live example you
  can run right now_. One page entry = one chat line (≤240 chars —
  vanilla clients sanitize multi-line components, proven live).
- **Drift guard:** `devops/help.test.ts` imports the pure config/strat
  registries and fails if any page lists a key, subcommand, topic, or
  scenario the code doesn't have — or misses a new one. Live values
  (`{{stratCount}}`, `{{keyCount}}`, `{{topics}}`) are injected at render
  time, never baked into the prose.

The onboarding path, end to end, without leaving the game:

    /mcagi help            ← what is a squad? a strat? a tier?
    /mcagi prep            ← night · no spawns · resistance V
    /mcagi spawn zombie 6  ← the test squad forms around you
    /mcagi dump            ← watch it form, commit, and loop
    /mcagi verify m1       ← the automated gate, checked in chat

## 5. Error inspection (replaces `mcagi tail`)

`devops/capture.ts` is a ring-capped (1500 lines) in-memory bus. Every
`/mcagi` reply line passes through `recordReply`; every fail-open error —
ops-seam failures (`main/ops.ts` guard), effect-execution failures, say
failures — passes through `recordError`. `/mcagi errors [n]` prints the
tail in chat. The verify engine's checks read the same bus: **the checks
see exactly what the operator would see.**

## 6. Scenarios & verify (in-game acceptance walks)

Scenario files live in `devops/scenarios.ts` — the generalized
`bot-run.mjs`/CLI-scenario PLAN, now server-side. A scenario is an ordered
list of `{ t, cmd }` steps (seconds after start, `{player}` placeholder)
plus a check block. The engine (`devops/verify.ts`) is tick-driven
(`devopsTick` from the server-tick wiring), never wall-clock, never
auto-retrying — one send, one expect, report the miss.

Two kinds share one engine:

- **Walks** (`/mcagi run`): every step echoed to chat; observation.
- **Verifies** (`/mcagi verify`): quiet until the report — PASS/FAIL per
  check + `===== name: p/n checks passed =====`, delivered via tellraw.

Shipped: `m1` (the in-game acceptance walk — form → commit → killswitch →
clear → dissolve, 6 checks) and `m1-commands` (the full `/mcagi` surface,
no assertions). The CLI-era bot-join/bot-quit proofs are replaced by their
in-game equivalents; quit-dissolve stays covered by manual arena
observation and the M5 two-client gate (design/19).

Check vocabulary (pure functions over the capture view): `view.has(re)`,
`view.matching(re)`, `view.errorCount()`, `view.errors()` — all
vitest-tested with a fake env, no server (`devops/*.test.ts`).

## 7. Safety rails

- **One walk at a time** — a second `run`/`verify` while one is in flight
  is refused ("wait for its summary"). No interleaved evidence.
- **Never auto-retry a command** — a resend during a flaky tick
  fabricates evidence.
- **Capture resets per walk** — `beginRun` clears the bus, so checks never
  see stale lines from a previous session.
- **Spawn caps** — 1–32 per call, the 5 registered hostile types only.
- **Brain-only doctrine** — the console issues vanilla harness commands;
  it never touches brain state, mob stats, effects on mobs, or inventory.

## 8. Layout & repo conventions

```
kubejs/server_scripts/mcagi/
  devops/
    capture.ts         # reply/error ring bus            ≤120 lines
    actions.ts         # spawn/prep/clear plans ({player})
    verify.ts          # tick-driven scenario engine
    scenarios.ts       # shipped walks (m1, m1-commands)
    help.ts            # page router + live injection
    helpPagesCore.ts   # overview/squad/strat/tier/config
    helpPagesOps.ts    # killswitch/phases/telemetry/ops/verify/scenario/errors
    router.ts          # subcommand dispatch → CommandResult + effects
  main/
    chat.ts            # the ONLY impure wiring: delivery, effects, tellraw,
                       # capture recording, verify tick pump
    commands.ts        # pure parse; devops subs dispatch to the router
```

- Same size rules as the rest of the mod code (≤120 lines / ≤60-line
  functions), enforced by `scripts/check-limits.mjs` on `kubejs/**`.
- Pure logic (plans, engine, pages, router) has **no** KubeJS imports at
  module top — vitest-tested like the brain layers; the fake-env suites
  drive a full verify walk headlessly.
- Wiring changes (`chat.ts` registration, tick pump) need a full server
  restart — `/kubejs reload` does not re-register event hooks.

## 9. What was retired

`tools/cli/` (mcagi.mjs, repl, transport, scenarios, help pages — 1015
lines + mineflayer dep) and `design/20-cli.md` are deleted. The npm scripts
`cli`/`bot-test`/`verify` are gone; acceptance is `/mcagi verify m1` in
the arena. Knowledge transferred, not lost: scenario steps, check
vocabulary, safety rails, help content, and the schema format lock all
migrated into `devops/` with drift guards.
