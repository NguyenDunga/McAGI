# kubejs/ — Design Summary

The entire brain lives here as scripts. v1 is 100% KubeJS TypeScript — no custom
Java mod. The repo root *is* the modpack's `kubejs/` content plus dev tooling
(`package.json`, `tsconfig.json` extending ProbeJS-generated `typings/`,
`tests/`, git-ignored `dev-instance/`).

## Stack

- **NeoForge** — platform; server-side only, players need no mod installed. (Settled over Fabric after `design/17-library-audit.md` — Fabric KubeJS is dead above MC 1.20.1.)
- **KubeJS** — scripting runtime with full entity/level/block API + Java interop.
- **ProbeJS** — dumps complete TypeScript typings of the running game/KubeJS API;
  every field/method name is typed ground truth (no wiki archaeology, no NBT
  gambling). Re-dump after any KubeJS/game version change; record the version in
  `typings/DUMPED-AGAINST.md`.

## Directory roles

```
kubejs/
├── server_scripts/
│   └── mcagi/          → the brain (state, config, scheduler, squad logic,
│       │                primitives L1–L5, strat registry, mob behaviors)
│       ├── primitives/ → L1–L5 typed wrappers (bottom dependency layer)
│       ├── movement/   → movement catalog: parkour, strafe, climb, path
│       │                 policies, guards (caller layer for the mob base)
│       ├── adaptation/ → observe → tags → PlayerBonus → reactive quirks
│       │                 (player/environment adaptation)
│       ├── strat/      → one file per composition-keyed strat
│       └── mobs/       → one file per vanilla mob behavior
└── startup_scripts/    → reserved; no data registrations needed in v1
```

## Dependency rules (no cycles)

```
mobs/*, strat/*  →  movement/*, primitives/*, state, config
movement/*       →  primitives/*, state, config   (catalog above raw L4)
adaptation/*     →  state, config, primitives/* (observation + reactions)
brain.ts         →  state, strat/index, mobs/index, adaptation
primitives/*     →  state, config            (bottom layer)
```

A strat or mob file must never import another strat/mob file.

## Hard rules this folder must never violate

1. Brain-only changes — never modify mob stats, effects, or inventory.
2. No custom entities — vanilla entities only (arrows where tech needs them).
3. Enderman `setBlock` only under strict vanilla-plausibility rules (07 spec).
4. No fairness layer — no caps, no mercy; vanilla cues are the only tells.
5. Assume all gamerules/default game settings.

## No-Java stance / perf hatch

`setTarget`, creeper fields, and `Arrow` construction are reachable via ProbeJS
typings / `Java.loadClass` interop. A tiny companion NeoForge mod is only opened
if M2 perf testing shows JS-interop overhead exceeding ~10% of tick budget
(OUTLINE decision: perf hatch).