# Insane Mobs (McAGI)

A NeoForge + KubeJS + ProbeJS modpack that gives overworld hostile mobs
(zombie, skeleton, creeper, spider, enderman) **current-Minecraft-PvP-level
teamwork**: squad brains commit to 32 composition-keyed strats — arrow
crossfires, launched creepers, spider wraps, enderman boxing — scored against
live terrain, looping break → regroup → rescore until the squad is dead.
Brutally unfair, vanilla-looking, every death a spectacle.

> **North star:** a boring death (creeper sneaks up, one-shot) is a design
> failure, even if it kills.

**Status:** M0 closed · M1 code-complete · M2 in progress — live status in
`MILESTONES.md`; milestone plan indexes in `plans/M*/README.md`.

## How to navigate

| Entry point | What it answers |
|---|---|
| `OUTLINE.md` | *What* the pack is + the settled decision index (never contradicted) |
| `MILESTONES.md` | *Where we are* — pipeline, tracks, milestone cards, risk register, gate log |
| `design/` | *How* — 15 specs; start with `design/README.md` for the reading order |
| `GLOSSARY.md` | Every pack-specific term (ghosting, inert ammunition, wrap, anvil, …) |
| `kubejs/` | The implementation tree — every folder has a README, every planned `.ts` has a same-named `.md` |
| `tests/` | Vitest suite specs — one `.md` per planned test file, pure logic only |
| `plans/M*/` | Per-milestone work-package indexes (M1–M5) |

## Hard rules (apply to every file in this repo)

1. **Brain-only** — never modify mob stats, effects, or inventory.
2. **No custom entities** — vanilla mobs only (arrows where tech needs them).
3. Enderman `setBlock` only under the strict plausibility rules (`design/07`).
4. **No fairness layer** — no caps, no mercy; vanilla cues are the only tells.
5. Assume all gamerules/default game settings.

## Repo shape

```
McAGI/
├── OUTLINE.md            # index: pitch, features, decision log
├── GLOSSARY.md           # vocabulary
├── design/               # specs 00–14 + VERIFY.md (see design/README.md)
├── kubejs/
│   └── server_scripts/mcagi/   # the brain: state/config/tick/brain +
│       │                       # primitives/ movement/ adaptation/ strat/ mobs/
│       └── …                   # each folder + planned .ts has a .md spec
├── tests/                # vitest specs (harness + 8 suites) — no game imports
├── typings/              # ProbeJS dump output (git-ignored)
└── dev-instance/         # test modpack: NeoForge + KubeJS + ProbeJS (git-ignored)
```

Server-side only — players joining need no mod. v1 is 100% KubeJS TypeScript;
a companion mod is opened only if the M2 perf gate says so.

## Milestones at a glance

M0 environment + lever proofs (`design/VERIFY.md`) → M1 brain core →
M2 archer/shield strats → M3 artillery → M4 enderman/spider/composite →
M5 polish & tier-5 stress. Detail: `design/08-perf-testing.md`.
