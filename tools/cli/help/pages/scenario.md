# Scenario files

Scenarios are declarative walks: `tools/cli/scenarios/<name>.mjs` exports
steps anchored to the bot's spawn time:

    { t: 4,  send: "execute at mcagi-bot run summon minecraft:zombie ~2 ~ ~" }
    { t: 10, send: "mcagi dump" }
    { t: 16, bot: "/mcagi dump", expect: /mobs=\d+ players=1/ }

- `t` — seconds after the bot spawns
- `send` — server command (console in boot mode; through the bot in attach)
- `bot` — force the **player** source (required when the proof is chat
  delivery: console-source replies never reach the bot's chat)
- `expect` — regex asserted against the chat/console capture at the end

`mcagi run <name>` executes and prints; `mcagi verify <name>` adds the
assertion block and a pass/fail summary with exit code. Walks observe,
verifies gate — same engine, different ending.

Safety rules baked into the runner: never auto-retry a command (a resend
during a flaky tick fabricates evidence), every sent command is echoed
with its source tag, and the transcript is the evidence artifact.