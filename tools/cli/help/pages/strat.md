# Strat

A **strat** is a named set play keyed by squad composition —
`zombie_zombie`, `skeleton_creeper`, `full_squad`… The catalog holds
{{stratCount}} entries (append-only registry; `dummy` is the M1 test
probe, not a real play). One strat executes at a time per squad.

Each strat is an ordered list of **steps**. The brain:

1. collects candidate strats whose required roles the squad covers,
2. scores each against live terrain + squad state,
3. commits the highest score (ties → later registry entry),
4. runs steps until one breaks (target lost/dead, member dead, timeout),
   then break → regroup → rescore.

That loop is the whole personality of the mod: squads never stop
re-planning, so every fight escalates instead of stalling.

## Seeing it live

    /mcagi dump                  ← squad#N … phase=executing strat=<key> score=<n>
    /mcagi strat dummy off       ← kill switch — the scorer skips disabled strats

A squad sitting at `phase=scoring strat=null` for a long time means no
candidate fits the composition — check `help config` (squadCap) and
killswitches in the dump.