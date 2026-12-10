# 20 — Operator CLI (`mcagi`)

One binary, `mcagi`, owns **full operator control over the mod from a
terminal**: attach to a live server, drive `/mcagi` and vanilla test commands
with autocomplete, tail correlated debug logs, run test-spawn macros and
scenario acceptance walks — with **zero human-in-the-loop game time**.

Status: design. Landing checklist in §10. Owner of: the CLI tool itself.
Owns nothing in-game — this doc never changes brain code; it adds one
read-only subcommand (`/mcagi schema`, §3) owned by `02-state-config.md`.

## 1. Purpose & non-goals

**Purpose.** Every acceptance gate in `08-perf-testing.md` and `MILESTONES.md`
currently costs a human at a keyboard (or a bespoke one-shot script like
`scripts/bot-run.mjs`). The CLI is the productized replacement: a REPL and a
script mode that speak to the server, parse replies, assert, and report — so
"test M1/M2/M3/M4 in the real server" becomes `mcagi verify m2`, one command.

**Non-goals.**
- Not a player-facing tool. It is dev/ops-only; nothing in the mod depends on it.
- Not a second config surface. `/mcagi` (`02` §Commands) stays the only config
  UX; the CLI is a *client* of it, never a bypass.
- No game logic. Brain-only doctrine untouched: the CLI issues commands, it
  never imports or mutates brain state directly.
- No persistence of its own. History/autocompletion are caches; the server is
  the source of truth, re-fetched every attach (§3).

## 2. Transport

Proven facts drive the choice (`MILESTONES.md` §5, `scripts/bot-run.mjs`):

| Mode | Channel | Verdict |
|---|---|---|
| **`attach` (default)** | mineflayer bot joins a *running* server as a real player | ✅ primary — proven 9/9; real `PlayerEvents`, real chat delivery to the runner's own client |
| **`boot`** | CLI spawns the server (`win_args.txt` + pinned JDK), controls it over **stdin console** *and* joins its own bot | ✅ arena mode — console for world control, bot for in-game observation; this is exactly `bot-run.mjs`'s proven topology |
| `rcon` | vanilla RCON | ❌ rejected for v1 — RCON cannot *receive* chat/system-chat, so broadcast delivery (a core proof) is unobservable; console-echo parsing would duplicate the bot for no gain |

**Bot channel contract (extracted from `scripts/bot-run.mjs`, unchanged):**
1. Register KubeJS payload channels (`minecraft:register`, `custom=true`)
   during the **configuration** phase, else NeoForge kicks with
   `invalid_player_data`. Channel list lives in `transport/bot.mjs` and is
   re-enumerated from the KubeJS jar whenever the mod version bumps.
2. Chat replies are read via `messagestr`; `/mcagi` replies are per-line
   system-chat components (multi-line components are client-sanitized — a
   settled live finding, never regress this).
3. Commands run **as the bot** (`bot.chat("/mcagi …")`) whenever the proof
   needs the *player* source (broadcast delivery, source-scoped output).
   Console-source commands are for world control in `boot` mode only —
   console replies never reach the bot's chat (proven live).

## 3. Schema — autocomplete without drift

Autocomplete must never lie about what the server accepts. Three sources,
fetched/derived at attach time, in priority order:

1. **`/mcagi schema` (new subcommand, requires a `02` amendment).** Prints
   machine-parseable lines: `schema v1`, `keys: enabled tier squadCap …`,
   `tiers: 1 2 3 4 5`, `strats: dummy zombie skeleton …` (all catalog keys),
   `subs: tier config strat dump reload schema`. Split across chat lines to
   respect the 256-char component limit. The CLI caches it per attach;
   `mcagi schema --refresh` re-fetches. Fallback if absent (old bundle):
   static schema compiled into the CLI, with a loud `schema: static` marker.
2. **Static grammar** in `transport/schema.mjs` — subcommand verbs, argument
   shapes, world-control verbs (`spawn`, `tp`, `give`, `time`, `gamerule`,
   `effect`, `kill`, `summon`).
3. **Dynamic state** — after every `dump`, the CLI learns live strats-with-
   killswitch-state and squad ids, so `mcagi strat dummy <TAB>` offers only
   `on`/`off` and `mcagi squad <TAB>` offers real squad ids.

**Format lock:** the dump/schema line formats are regex-locked by a vitest
suite (`tools/cli/format.test.ts`, pure-string fixtures copied from a live
server) — a format change breaks tests before it breaks the CLI.

## 4. REPL & command grammar

```
mcagi                     # interactive REPL (attach: auto-join localhost:25565)
mcagi boot                # spawn .server, wait for Done, attach bot
mcagi -c "<cmd>"          # one-shot: send /mcagi subcommand, print lines, exit
mcagi run <scenario>      # scripted walk (§7)
mcagi verify <gate>       # scenario + assertions, exit code = pass/fail (§7)
mcagi help [topic]        # built-in mod explainer (§5)
mcagi tour                # guided onboarding — every step explained (§5)
mcagi tail [--grep re]    # live log tail (§6)
```

REPL features, all local, all cached:
- **Tab autocomplete** — context-aware from §3 sources: first word = subcommand
  + world verbs; `/mcagi config <TAB>` completes *config keys* and shows the
  current value inline (`squadCap=6`); `strat <TAB>` completes catalog keys.
- **History** — `~/.mcagi-history` (readline default), deduped.
- **Echo policy** — every sent command is printed with its source tag
  (`→ [bot] /mcagi dump`, `→ [console] time set night`).
- **Pass-through** — anything unrecognized is sent verbatim as a server
  command (`/`-prefixed or not); the CLI never silently swallows input.

Grammar for world control is deliberately thin: the CLI wraps only what the
acceptance walks need (§7) plus pass-through. It is a *macro engine over
vanilla commands*, not a second command registry.

## 5. Help & onboarding — the mod, explained to a stranger

`mcagi help` is the CLI's built-in explainer: it teaches the mod model
(squad → brain → strat → commit loop), the command vocabulary, and what to
run next — written for someone with **zero prior knowledge of the mod**.

- **`mcagi help`** — overview: the 30-second pitch ("overworld mobs fight as
  coordinated squads; in these tests *you* are the target"), the core nouns
  (squad, leader, role, strat, tier, killswitch, commit, phase), and the
  first four commands to try (`boot`/`attach` → `dump` → `spawn` →
  `verify m1`).
- **`mcagi help <topic>`** — one page per concept: `squad`, `strat`, `tier`,
  `config`, `killswitch`, `phases`, `telemetry`, `ops`, `verify`, `tail`,
  `scenario`. Page shape is fixed: *what it is → why it exists → a live
  example you can run right now*.
- **`mcagi help config <key>` / `help strat <key>`** — detail on one knob or
  strat: type, range, default, effect, and what changing it does to squad
  behavior. Values are injected from the live schema (§3), so a page can
  never describe a key the server no longer has.
- **`mcagi tour`** — guided onboarding: the CLI explains each step *before*
  running it — attach → dump (with a line-by-line gloss of every field:
  `leader=uid0`, `phase=executing`, `rescoreCd`, `score`) → prep → spawn →
  watch the squad form → read the commit line. This is the "never seen the
  mod" path, end to end, without leaving the terminal.

**Content model.** Pages are static curated prose in `tools/cli/help/`,
written from `GLOSSARY.md` + the design docs (canonical wording — the CLI
never invents definitions at runtime). **Drift guard:** a vitest suite
imports the pure `config` and `strat` modules and fails if any help page
lists a key, tier, or subcommand the code doesn't have — or misses a new
one. Same lock discipline as the §3 format tests. Live values (current
tier, killswitch state, catalog count) are injected at render time, never
baked into the prose.

## 6. Debug log tail & correlation

`mcagi tail` watches the right log per mode (`boot`: `server.log`;
`attach`: newest `logs/latest.log`), streams with:
- **Filter presets** — `--mcagi` (`[mcagi]` lines only), `--errors`
  (`Error in`, `op failed`, `UnsupportedOperation`, `Exception`), or `--grep <re>`.
- **Severity color** — ERROR red, `[mcagi]` cyan, payload/kick strings bold.
- **Correlation** — every bot-received chat line is interleaved into the
  stream with a `«chat»` marker and shared timestamp, so a dump sent at T
  lines up with the server-side lines at T (the single most common
  "which side printed this" question, answered inline).
- **Watch mode** — `mcagi tail --watch-op-failed`: stays silent until a
  fail-open op error appears, then dumps the last 50 lines. Fail-open
  errors are the failure class this project actually produces (§2, live).

## 7. Test spawn & scenarios

**Spawn macros** (thin sugar over vanilla, always bot-relative):
```
mcagi spawn zombie 6          # 6 zombies at the bot's feet, night assumed off
mcagi scenario prep           # time set night · doMobSpawning false · resistance V 300
mcagi clear hostiles          # kill leftover zombies/skeletons (worlds persist!)
```

**Scenario files** — `tools/cli/scenarios/<name>.mjs`, the generalized
`bot-run.mjs` PLAN: an ordered list of `{ t, send|bot, expect? }` steps plus
an assertion block. Two kinds share one runner:
- **Walks** (interactive observation): prep, spawn, dumps at offsets.
- **Verifies** (gates): steps + `expect` regexes + final pass/fail summary and
  process exit code. `mcagi verify m1` **is** the current 9-check bot walk —
  landing the CLI retires `scripts/bot-run.mjs` (kept as the reference
  fixture for format locks).

Shipped scenarios at landing: `m1-squad` (formation/cap/commit/dissolve —
today's 9 checks), `m1-commands` (the full `/mcagi` plan: tier/config/
killswitch/reload parity — today's 22-echo arena plan), `m2-volley` (stub:
skeleton squad, burst-arrival observation hooks, unfired until M2 arena gate).

**Assertion library** (`expect` vocabulary): `dumpHas(re)`, `chatHas(re)`,
`noOpFailed()`, `players=n`, `squads=n`, `stratCommits(key?)`, plus
`within(ms)` timing bounds. All pure functions over captured buffers —
testable without a server.

## 8. Safety rails

- **Localhost by default.** Remote hosts require an explicit `--host`.
- **Destructive commands need `--force` or REPL confirmation**: `stop`,
  `kill @e[…]` without a type filter, `gamerule` mutations outside a scenario.
- **Never auto-retry a command** — a resend during a flaky tick fabricates
  evidence. One send, one expect, report the miss.
- **Scenario steps are append-only and timestamped** in the report — the
  printed transcript is the evidence artifact (`tools/cli/reports/`,
  gitignored), never mutated after the run.
- The CLI holds op-level power; it is documented as such. It has no
  moderation features by design (this is a dev server tool).

## 9. Layout & repo conventions

```
tools/cli/
  mcagi.mjs            # bin: arg dispatch (npm run cli -- <args>)
  repl.mjs             # readline loop + autocomplete wiring      ≤120 lines
  transport/
    bot.mjs            # mineflayer + channel registration        ≤120 lines
    console.mjs        # boot mode: spawn server, stdin/stdout    ≤120 lines
    schema.mjs         # §3 sources + static grammar              ≤120 lines
  scenarios/           # *.mjs walks/verifies (§7)
  help/                # static explainer pages + drift-guard fixtures (§5)
  lib/                 # expect library, log tail, report writer
  format.test.ts       # dump/schema regex locks (vitest, no server)
```

- Same size rules as the mod code (≤120 lines / ≤60-line functions), applied
  by extending `scripts/check-limits.mjs` to `tools/**/*.mjs`.
- Pure logic (schema parsing, expect library, log filters) has **no**
  mineflayer/fs imports at module top — vitest-tested like the brain layers.
- `npm run cli` and `npm run verify -- m1`; `mineflayer` is already a dep.
- `bot-run.mjs` becomes `tools/cli/scenarios/m1-squad.mjs`; the `.server/`
  copy is deleted (gitignored anyway).

## 10. Landing checklist

1. `02-state-config.md` §Commands: add `/mcagi schema` row (read-only,
   line-split, §3) + `main/commands.ts` impl + format-lock fixture — the only
   in-repo code change; ship it as its own commit *before* the CLI.
2. `transport/bot.mjs` + `transport/console.mjs` extracted from
   `scripts/bot-run.mjs` (proven code, moved not rewritten).
3. REPL + autocomplete + `tail` + `help` pages + drift guard (CLI-M1). Then
   `tour` + scenarios + `verify` (CLI-M2, retires `bot-run.mjs`). Then watch
   mode + reports (CLI-M3).
4. `check-limits` extended to `tools/`; `design/README.md` index + ownership
   map updated in the same commit as this doc's first implementation step.
5. `OUTLINE.md` decision index: one line — "Operator CLI owns terminal
   control; `/mcagi` stays the only in-game config UX."