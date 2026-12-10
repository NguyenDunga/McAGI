# main.ts

Entrypoint and event wiring for the whole pack. Owns no logic itself — it
routes KubeJS events into `tick.ts`, `state.ts`, and `brain.ts`.

## Responsibilities

| Hook                 | Action                                                                                                                                                                                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Server tick (post)   | delegate to `tick.ts` scheduler → phase groups                                                                                                                                                                                                                           |
| Entity join level    | register hostile mobs of the 5 v1 types (zombie, skeleton, creeper, spider, enderman) into `state.mobs` with uid, phase, variant key                                                                                                                                     |
| Entity leave / death | unregister from `state.mobs`; notify the squad (triggers break/regroup if leader or member died)                                                                                                                                                                         |
| Player join / quit   | begin/stop per-tick velocity sampling (position delta) into the `players` map for ballistic prediction                                                                                                                                                                   |
| Chat event           | `/mcagi` command tree: config subs (`tier`, `config`, `strat`, `dump`, `reload`, `schema`) + operator-console subs (`help`, `spawn`, `prep`, `clear`, `scenarios`, `run`, `verify`, `errors`) — parsing pure in `commands.ts`/`devops/`, wiring in `chat.ts` (design/20) |

## Notes

- The only file that imports KubeJS event APIs directly for wiring; all other
  modules stay logic-only where possible. The `/mcagi` command wiring itself
  lives in `chat.ts` (same folder, same rule); `main.ts` imports it.
- Event-wiring changes require a full server restart (`/kubejs reload` does not
  re-register these hooks).
