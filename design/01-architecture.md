# 01 — Architecture (NeoForge + KubeJS + ProbeJS)

## Repository layout

The repo IS the modpack's `kubejs/` content + dev tooling.

```
McAGI/
├── OUTLINE.md                    # index: pitch, features, decision log
├── design/                       # specs (this folder)
├── package.json                  # typescript/tsgo, vitest, prettier
├── tsconfig.json                 # extends ProbeJS-generated typings
├── kubejs/
│   ├── server_scripts/
│   │   └── mcagi/
│   │       ├── main.ts           # event wiring: ServerTickEvent, join/leave, /mcagi commands
│   │       ├── state.ts          # ⭐ single source of truth (02-*.md) — all mutable state lives here
│   │       ├── config.ts         # knobs + tier presets (02-*.md)
│   │       ├── tick.ts           # phase-stagger scheduler (below)
│   │       ├── brain.ts          # squad detect → roles → scoring → commit loop (04-*.md)
│   │       ├── primitives/       # L1–L5 typed modules (03-*.md)
│   │       │   ├── aggro.ts      #   forceTarget()
│   │       │   ├── arrow.ts      #   ballistic solver + shoot
│   │       │   ├── rotation.ts   #   lookAt wrapper (delta-batched)
│   │       │   ├── motion.ts     #   setDeltaMovement + fling solver
│   │       │   └── fuse.ts       #   prime / charge creepers
│   │       ├── strat/            # one file per composition key (05-*.md)
│   │       │   ├── _types.ts     #   StratDef interface
│   │       │   ├── index.ts      #   STRATS registry
│   │       │   └── *.ts
│   │       └── mobs/             # one file per mob (06-*.md)
│   │           ├── _types.ts     #   MobBehavior interface
│   │           ├── index.ts      #   behaviors registry
│   │           └── zombie|skeleton|creeper|spider|enderman.ts
│   └── startup_scripts/          # reserved (no registrations needed in v1)
├── typings/                      # ProbeJS dump output; git-ignored, note "dumped against" version
├── tests/                        # vitest: solvers, scoring, commit loop, strats (pure logic)
└── dev-instance/                 # test modpack: NeoForge + KubeJS + ProbeJS (git-ignored)
```

## Dependency rules

```
mobs/*, strat/*  →  primitives/*, state, config
brain.ts         →  state, strat/index, mobs/index
primitives/*     →  state, config            (bottom layer)
tests/*          →  anything pure (no game imports — solvers must stay pure math)
```

No cycles. A strat or mob file must never import another strat/mob file.

## Entrypoints (`main.ts`)

| Hook | Responsibility |
|---|---|
| Server tick (post) | `tick.ts` scheduler → phase groups |
| Entity join level | register hostile mobs of the 5 v1 types into `state.mobs` (uid, phase) |
| Entity leave / death | unregister; notify squad (triggers re-strategize if leader/member died) |
| Player join/quit | velocity sampling (position delta per tick) for ballistic prediction |
| Chat event | `/mcagi …` command tree (config, dump, reload) |

## Scheduler & stagger

Every registered mob carries `phase = uid % 4`. `ServerTickEvent` (post) runs
only phase `tick % 4` that tick:

- **L1 pass** (every tick, all mobs): `forceTarget` for mobs whose squad is
  `executing` and whose reaction-latency gate allows (tier-scaled, 03-*.md).
- **Brain pass** (phase group): per-squad step execution for squads whose leader
  is in this phase.
- **Rescore clock**: per-squad `rescoreCd` decremented in the leader's phase;
  on zero → SCORING pass (04-*.md). Heavy work (terrain scans, scoring) only
  happens here — never in the per-tick path.

Mob `uid` = process-wide counter; `state.mobs` is a `Map<uuid, MobState>` with
entity refs cached at join (never re-lookup entities by id in hot paths — the
JS↔Java boundary is the main perf cost; batch everything).

## No-Java stance

v1 is 100% KubeJS scripts — `setTarget`, creeper fields, `Arrow` construction are
all reachable via ProbeJS typings / `Java.loadClass` interop. A tiny companion
companion NeoForge mod is only opened if M2 perf testing shows JS-interop overhead exceeding
budget (OUTLINE decision: perf hatch).

## Dev workflow

1. `dev-instance/` = modpack with NeoForge + KubeJS 2101.7.x + ProbeJS 8.0.3 for MC 1.21.1 (pinned pair — 17-library-audit §7).
2. Re-run `/probejs` dump after any KubeJS/game version change; commit a
   `typings/DUMPED-AGAINST.md` note.
3. `npx tsgo --noEmit` (or tsgo watch) for typecheck; `vitest` for logic tests.
4. Hot-reload scripts into the running instance (KubeJS `/kubejs reload`) for
   iteration; full restart for event-wiring changes.