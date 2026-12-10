# M3 Arena Gate — Handoff (2026-12-10 ~19:10)

State when this was written: **M3 code gate green, arena gate open.** Build ✓
(check-limits + tsgo), tests ✓ 311/311. Everything below is uncommitted in the
working tree and was committed as the WIP snapshot this file ships with.

## What's in the tree (uncommitted → now committed as WIP)

- `brain/ctx.ts` — `scanIfNeeded`: fresh `safeScan` at the scoringPass commit
  decision (never in-step), counted probe, reports `terrain scan probes=N`
  through the capture bus for the ≤40 budget gate. Threaded via
  `brain/index.ts` → `loop.ts` → `main.ts`.
- `main/probe.ts` — live `TerrainProbe` over the KubeJS level wrapper's
  `getBlock` (fail-open → null → zeroTerrain).
- `main/ops-handles.ts` — structural handles split out of `ops.ts` (size rule):
  `EntityHandle` (+ optional M2/M3 surface: `setSwellDir/setYaw/setPitch/
  getNbt/setNbt/level`), `NbtWriter`, `MinecraftServerLike`, `LevelHandle`.
- `main/ops-l5.ts` — `extendL5Ops`: `shootArrow` (spawnEntity + configure fn,
  Vec3-instance trick), `lookAt`, `prime` (setSwellDir(1) + NBT `Fuse` RMW +
  `fuseWatch`), `defuse`, `charge` (NBT `powered`). `noteFuseDeath` logs
  `fling-arrival uid=… err=…t` for the ±2t gate.
- `main/ops.ts` — `mobEntity`, `anyBoundLevel`, **`runServerCommand`**:
  this KubeJS build has NO `Server` global (canary-proven); console route is
  `level.self().getServer().getCommands().performPrefixedCommand(
  createCommandSourceStack(), cmd)` (permission 4).
- `main/chat.ts` — all console execution switched to `runServerCommand`;
  `getTextName()` replaces `getName()` (1.21.1 CommandSourceStack has no
  getName — canary-proven). `kubejs-globals.d.ts`: `Server` decl removed.
- `devops/scenariosM3.ts` + tests — the m3 acceptance walk (5 checks: commit,
  fuse primes, ±2t arrival, ≤40 probes, zero fail-open errors) + registry.

## Live-arena findings so far (from `.server/server-console.log`)

1. **`~+N` is NOT valid fill syntax** — `fill … ~+8 …` → "Expected double"
   (user-proven; the 18:57 verify's box fills died on this). Use plain `~N`.
   **Fixed in `scenariosM3.ts`** (the only `~+` occurrences in the tree).
   Earlier `BOX_*` checks "passing" at 18:46 were residual bedrock from the
   18:29/18:38 fills, not proof `~+8` worked.
2. **Summoned mobs die almost immediately** — the 18:57 verify's real blocker:
   `mobs=0` at the t=8 dump and "No entity was found" at t=16, i.e. the
   summoned zombie/creeper were gone within seconds. Direct probes at 19:07–
   19:08 (via `console.cmd`):
   - `summon minecraft:zombie -25 66 53` → registered (mobs=1) → gone <40s.
   - `tp perfbot -25 66 53` + `execute at perfbot run summon …` → mobs=2
     registered → **1 dead within 3s**.
   So registration (`EntityEvents.spawned` → `registerMob`) works fine. The
   entities die right after spawn — **cause not yet identified**. Strongest
   hypothesis: environment at the summon spot (perfbot's position sits outside
   the old arena floor at `-47..-17 × 65..85 × 57..87`; `-25 66 53` has z=53,
   possibly no floor ⇒ fall/void). Not proven.
3. Everything else in the M3 chain is canary-proven live: setSwellDir/NBT RMW,
   EntityType statics + `level.spawnEntity`, getBlock stringifies to registry id,
   console command route, getTextName.

## User directive (design change for the next step)

> "Why not write test code and trigger using command" — stop poking the server
> console and guessing. Put the diagnostics **in the bundle** as code and
> trigger them with one command.

Concretely, next session should:

1. **Build an in-game diagnostic** (e.g. `mcagi diag` op or an "m3-diag"
   scenario/walk): tp to a proven floor, `if block` floor checks, build the
   bedrock box with `~N` syntax, summon the pair, then report through the
   capture bus — summon Pos, registered mobs, and (key) a **death-cause hook**
   (`EntityEvents.died`/death event already wired in `main.ts` — extend
   `unregisterMob` path to log type + last pos + tick so instant deaths are
   self-explaining). One `/mcagi` command in, one report out; no console
   archaeology.
2. Note: `verify` reports go to the commanding **player** via tellraw; with a
   console source `sourcePlayer` returns "" and reports vanish. The diagnostic
   should `console.info` (or tellraw the nearest player) so console-triggered
   runs are observable in `server-console.log`.
3. Diagnose the instant deaths with that tool (check the floor under the summon
   point before summoning; prefer the built arena at `-47..-17 × 65..85 × 57..87`
   or a freshly filled box).
4. Then run the real gate: `/mcagi verify m3` as perfbot (real player, ops.json)
   — checks: pair commits (`strat=zombie_creeper|skeleton_creeper`), fuse
   primes, ±2t fling arrival, ≤40 scan probes, zero fail-open errors. Requires
   tier ≥4 (charge gate) — the walk sets it.
5. On green: tick the `plans/M3/README.md` Gate boxes + `MILESTONES.md` M3
   section, and move OUTLINE if a settled line moved.

## How to run the arena

- Server supervisor: `node scripts/server-run.mjs` (spawns NeoForge with
  `.jdk/`, logs to `.server/server-console.log`, forwards new lines of
  `.server/console.cmd` to stdin). A server was still running at handoff time
  (java PID 78236 as of 19:08).
- Bundle: `npm run bundle` → `.server/kubejs/server_scripts/mcagi.js`; reload
  via `/reload` in console.cmd (previous session reloaded ~every iteration).
- Gates before committing again: `npm run build` + `npm test` (both green at
  handoff).