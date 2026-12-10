# devops/ — the in-game operator console (design/20)

Everything the retired `mcagi` CLI could do, as `/mcagi` subcommands —
run, test, and debug the mod without leaving the game.

## Module map

| File                        | Owns                                                                   |
| --------------------------- | ---------------------------------------------------------------------- |
| `capture.ts`                | reply/error ring bus — what the operator sees is what checks see       |
| `actions.ts`                | spawn/prep/clear command plans (`{player}` placeholder)                |
| `verify.ts`                 | tick-driven scenario engine (steps → execute → checks → report)        |
| `scenarios.ts`              | shipped walks: `m1` (6-check acceptance), `m1-commands` (surface tour) |
| `help.ts` + `helpPages*.ts` | `/mcagi help [topic]` — curated pages, live-value injection            |
| `router.ts`                 | subcommand dispatch → `CommandResult` (+ vanilla `effects`)            |
| `walks.ts`                  | one-walk-at-a-time state, env binding, tick pump                       |

All pure — no KubeJS imports; vitest drives full walks with a fake env.
The only impure wiring is `main/chat.ts` (delivery, `Server.runCommand`,
tellraw, capture recording, tick pump).

## Command surface

`/mcagi help · spawn · prep · clear · scenarios · run · verify · errors`
join the config subs (`tier · config · strat · dump · reload · schema`).

Spec: `design/20-operator-console.md`. Drift guards: `help.test.ts`
(pages vs registries), `scenarios.test.ts` (walk shape),
`main/commands.test.ts` (schema format lock).
