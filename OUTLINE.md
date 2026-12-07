# Project: Insane Mobs — Hostile AI Overhaul

Give overworld hostile mobs current-Minecraft-PvP-level teamwork. Brutally unfair,
vanilla-looking, and every player death should be a **spectacle** — never a boring one-shot.

**Target:** latest MC (26.3+) · **Stack:** Fabric + KubeJS + ProbeJS (TypeScript) ·
**Specs:** [`design/`](design/) · This file is the index, nothing more.

## North star

> A boring death (creeper sneaks up, one-shot) is a design failure, even if it kills.

## Hard rules

1. Brain-only changes — never modify mob stats, effects, or inventory (effects only if naturally spawned).
2. No custom entities — vanilla entities only, and only where the tech needs them (arrows).
3. Enderman building may use `setBlock` but must stay vanilla-plausible (whitelist ∩ nearby blocks, reach chains).
4. No fairness enforcement — no caps, no mercy; unfair is the goal, vanilla cues (hiss, draw sound) are the only tells.
5. Assume all gamerules/default game settings.

## Features (v1)

| Feature | One line |
|---|---|
| Squad brain | Mobs within cohesion radius form squads that commit to one strat, break → regroup → rescore until dead. |
| Forced targeting | Squads hard-target any entity via `setTarget` — mobs attack anything, including teammates (for launches). |
| Ballistic archers | Skeletons fire solver-aimed arrows at predicted positions — exact trickshot angles, crossfire volleys. |
| Shield zombies | Zombies body-block shot lines, intercept arrows, funnel the player into kill lanes. |
| Artillery creepers | Creepers are squad ammunition: remotely primed, flung mid-air (airburst), charged, or detonated to erase cover. |
| Wrapper spiders | Spiders use vanilla gaze-freeze to lurk, climb, and orbit the player in surround geometry. |
| Boxer/builder endermen | Solo: cage the player in real mineable blocks. In squads: build approach routes while the front bait-aggros. |
| Strat catalog | 12 composition-keyed strats (solo → `full_squad` composite finale), registry-driven. |
| Terrain-aware scoring | Strats scored by style points + live terrain (lava, ledges, cover, open sky) — best available play wins. |
| Difficulty tiers | Tiers 1–5 = presets of knobs (squad cap, reaction latency, cooldowns, strat flags). |
| Config | `/mcagi` command tree only — tier, squad cap, cohesion radius, per-strat kill switches. |

## Doc map (`design/`)

| File | Owns |
|---|---|
| `00-overview.md` | Philosophy, hard-rule rationale, stack |
| `01-architecture.md` | Runtime: modpack layout, scheduler, entrypoints |
| `02-state-config.md` | State model, config schema, tier presets |
| `03-primitives.md` | The five levers (L1–L5) + solver math |
| `04-squad-brain.md` | Squad detection, commit loop, scoring |
| `05-strat-catalog.md` | Every v1 strat, steps, break conditions |
| `06-mob-files.md` | Per-mob module APIs |
| `07-enderman-boxing.md` | Boxing/build patterns + plausibility rules |
| `08-perf-testing.md` | Budgets, arena, VERIFY list, milestones |

## Milestones (detail: `design/08`)

M0 environment + lever proof → M1 brain core → M2 archer/shield strats →
M3 artillery strats → M4 enderman/spider/composite → M5 polish & tier-5 stress.

## Decision index

Full history: git. Each line = the settled answer; rationale lives in the docs above.

- **Platform** — Fabric + KubeJS + ProbeJS; datapack/Sandstone abandoned (R7).
- **Scope** — overworld commons only: zombie, skeleton, creeper, spider, enderman.
- **Activation** — brain global & always-on, staggered `uid % 4`; no dormancy.
- **Targeting** — per-squad target; squad keeps it while ≥1 member has LOS (vanilla rules).
- **No stat mutation** — brain exploits existing stats/armor, never modifies (R1/R3).
- **No post-spawn effects** — spider stealth etc. is positioning only (R3).
- **Levers** — `setTarget` · `Arrow.shoot` · `lookAt` · `setDeltaMovement` · creeper fuse/`setCharged` (R5/R7).
- **No fairness layer** — burst caps & telegraph systems rejected; vanilla cues suffice (R2/R3).
- **Strat loop** — commit → execute → break → regroup → rescore; squad only shrinks; no recruiting (R6).
- **Scoring** — designer latitude; north star = amazing deaths; telemetry tunes weights (R6).
- **Squad size** — user-config hard cap (default 6); cohesion radius config (default 20).
- **Tiers** — pure knob presets; no mercy knobs exist (R3).
- **Config UX** — `/mcagi` commands only (R1).
- **Enderman cheat** — `setBlock` allowed under strict vanilla-plausibility rules (R5).
- **Gamerules** — assume defaults, no policing (R4).
- **Perf hatch** — companion Fabric mod only if KubeJS JS-interop overhead bites (R5/R7).