# main.plan.md — `main.ts` event wiring (WP6) — arena-only

**Spec:** `kubejs/.../mcagi/main.md`, `design/01` §Entrypoints.
**Depends on:** WP1–WP5 **and the real `/probejs` typings dump** (current
`.bin` dump is a stub PoC — event/entity API names unverifiable).

## `main.ts` — the only KubeJS-importing file

Owns no logic; routes events into the pure modules:

| Hook (KubeJS 2101.7.x names — confirm vs dump) | Action                                                                                                              |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Server tick (post)                             | `state.tickCount++` → `tick.runTick(tick, deps)`                                                                    |
| Entity join level                              | filter to the 5 v1 types → register: uid, `phaseOf(uid)`, variant key (`isBaby` read once), empty `techCd`          |
| Entity leave / death                           | unregister from `state.mobs`; notify squad (leader death → transfer happens at next rescan/loop)                    |
| Player join / quit                             | add/remove `players` entry; per-tick pos/prevPos sampling for velocity                                              |
| Chat event                                     | `/mcagi tier\|config\|strat\|dump\|reload` — backed by `config.ts`; `dump` pretty-prints config + live squad states |

Wiring rules: cache entity refs at join (never re-lookup by id in hot paths);
`/kubejs reload` does **not** re-register event hooks — full restart for
wiring changes (documented in file header).

## Acceptance

- [ ] `npm run build` clean against the real typings dump.
- [ ] No logic beyond routing — reviewer can't find a computation in main.ts.
- [ ] ≤120 lines; if the command tree overflows, split `mcagi/commands.ts`
      (pure arg-parsing) and keep main.ts as glue.
