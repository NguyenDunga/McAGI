# mcagi — Insane Mobs operator CLI

This server runs **Insane Mobs (McAGI)**: overworld hostiles (zombies,
skeletons, creepers, spiders, endermen) fight as coordinated squads. The
brain commits each squad to a named **strat** scored against live terrain,
then loops break → regroup → rescore until the squad is dead. The mod never
touches mob stats or inventory — it is pure tactical AI on vanilla behavior.
In these tests, **you are the target**.

## What the CLI does

| Command | Does |
|---|---|
| `mcagi` | REPL against a running server (bot joins as player `mcagi-bot`) |
| `mcagi boot` | start the pinned server + bot, then REPL — full control |
| `mcagi -c "<cmd>"` | one-shot `/mcagi` command; prints the reply, exits |
| `mcagi spawn <mob> [n]` | summon n mobs at the bot (test spawn) |
| `mcagi prep` / `mcagi clear` | night + no natural spawns + resistance / clear leftovers |
| `mcagi tail` | live server log — `--mcagi`, `--errors`, `--grep <re>` |
| `mcagi help <topic>` | this system, explained — topics below |
| `mcagi verify <gate>` | automated acceptance walk; exit code = pass/fail |

## The model in one paragraph

Mobs detect a player → form a **squad** (≤ `squadCap`, one leader) → the
leader's brain scores every **strat** the squad's composition allows →
commits the best → mobs execute its **steps** through a narrow ops seam →
a step breaks or times out → regroup → rescore. In-game control lives
behind `/mcagi`: `tier`, `config` (every knob), `strat` (killswitches),
`dump` (live state), `reload` (scripts) and `schema` (what this CLI
autocompletes from).

## First commands

    mcagi boot
    mcagi> help            ← what is a squad? a strat? a tier?
    mcagi> prep
    mcagi> spawn zombie 6
    mcagi> /mcagi dump     ← watch the squad form around the bot

Notes: in `boot` mode plain lines go to the server console; in `attach`
mode everything goes through the bot, which must be OPed (ops.json) for
world commands. `mcagi tail --errors` is your fail-open early-warning.

Topics: {{topics}}