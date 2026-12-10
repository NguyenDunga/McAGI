# Verify & scenarios

`mcagi verify <gate>` runs an automated acceptance walk and exits with the
result: a mineflayer bot joins as a **real player**, the walk spawns
hostiles, drives `/mcagi`, and asserts the observable outcome. No human at
the keyboard, ever.

    mcagi verify m1          ← 9-check real-player walk (form → commit → dissolve)
    mcagi run m1-commands    ← interactive walk, no assertions

What the M1 walk proves live (things vitest cannot):

1. `players=1` on login — real `PlayerEvents.loggedIn`
2. squad forms around the bot's real position (cap enforced)
3. a strat commits and executes (`phase=executing strat=…`)
4. killswitch lines appear
5. chat broadcast reaches the command-runner's own client
6. zero `op failed` — the ops seam is clean
7. `players=0` + squad dissolve on quit

Scenarios live in `tools/cli/scenarios/*.mjs` — see `help scenario`.
Exit code = pass/fail, so scripts and CI can gate on them.