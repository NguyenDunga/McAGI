# main.test.md — arena run (no vitest — game code is untestable headless)

**Venue:** `dev-instance/` test modpack (design/08 §arena). Prereq: real
typings dump + stack boots (M0 VERIFY #1 ✅).

## Script

1. Boot server, load scripts — no errors, no tracebacks in log.
2. Spawn 8 zombies + 4 skeletons in a player's vicinity.
3. `/mcagi dump` — squads form: correct sizes (≤ `squadCap` 6), leaders =
   lowest uid, `stratKey: dummy` commits within a few seconds.
4. Watch: dummy strat executes → break/regroup loop visible in dump
   (stepIndex/resetting), mobs chase target (`setTarget` not yet needed —
   vanilla chase suffices for dummy).
5. `/mcagi strat dummy off` → squads stop committing (kill switch);
   `/mcagi strat dummy on` → commits resume.
6. `/mcagi tier 5` → dump shows tier knobs; `/mcagi config squadCap 2` →
   squads re-form ≤2 on next rescan; `/mcagi config squadCap -1` → rejected
   with a chat error.
7. Kill the leader mid-step → leadership transfers, loop continues.
8. `/mcagi reload` → no-op parity, no state loss.
9. `enabled=false` path (config command or restart flag): all squads dissolve,
   mobs act vanilla.

## Pass criteria

Every step above observed once; any ❌ gets a fallback recorded **before M1
closes** (design/14 doctrine), and `OUTLINE.md` gets its decision-log line.
Result appended to `plans/M1/README.md` gate section.

## Unit format locks (vitest)

`main/commands.test.ts` locks the `/mcagi` parse + the `schema` reply format
(design/20 §3) — the console's drift contract. `devops/help.test.ts` locks
the help pages against the registries; `devops/*.test.ts` drive the verify
engine headlessly. A schema change must update design/20 in the same commit.
