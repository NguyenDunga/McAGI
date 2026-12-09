# AGENTS.md

## Project

**Insane Mobs (McAGI)** — a NeoForge + KubeJS + ProbeJS (TypeScript) modpack that
gives overworld hostile mobs (zombie, skeleton, creeper, spider, enderman)
PvP-level teamwork: squad brains commit to 32 composition-keyed strats
(crossfires, creeper launches, spider wraps, enderman boxing), scored against
live terrain, looping break → regroup → rescore until the squad is dead.
Brutally unfair, vanilla-looking, every death a spectacle.

- **Index / decisions:** `OUTLINE.md` — decides *what*; never contradicted.
- **Vocabulary:** `GLOSSARY.md` — canonical term definitions.
- **Specs:** `design/00–16` + `design/VERIFY.md` — decide *how*
  (architecture, state/config, primitives L1–L5, squad brain, strat catalog,
  mob files, enderman rules, movement, adaptation, shared types, step runner,
  telemetry, failure modes, perf/testing/milestones, M0 proofs). Reading order:
  `design/README.md`.
- **Implementation tree:** `kubejs/` — each folder has a `README.md` summary;
  each planned `.ts` file has a same-named `.md` describing what it must do.
- **Hard rules:** brain-only (never touch mob stats/effects/inventory) · no
  custom entities · enderman `setBlock` only under plausibility rules · no
  fairness layer · assume default gamerules.
- **Size limits:** no file over 120 lines, no function over 60 lines —
  enforced on `kubejs/**.ts` (not `tests/`) by `scripts/check-limits.mjs`,
  run by `npm run build` / `npm run dev`. Per-file opt-out:
  `// @lint-ignore max-lines` / `// @lint-ignore max-func`.
- **Tests:** `tests/` — vitest, pure logic only, no game imports.

## ALWAYS: batch reads and writes — one-shot, not one-by-one

**Due to technical limits of the local computer, every read and every write
always takes longer than thinking.** Latency of I/O dominates, never
computation. Therefore:

1. **Batch all independent tool calls** into a single step — read all files
   you will need at once, write all files you will create at once.
2. **Prefer one-shot over incremental** — one big write beats ten small ones;
   one batched edit call beats N edit calls; `find`/`grep` once beats probing
   file-by-file.
3. **Never serialize** an operation that does not depend on another's result.
   If call B doesn't need output of call A, they go in the same batch.
4. Think in full plans first, then execute the whole plan in the fewest I/O
   round-trips possible.

This rule overrides any habit of step-by-step exploration when the target set
of files/operations is already known.