# Telemetry

Every strat commit appends `{ strat, score, outcome, durationTicks }` to an
in-memory log (`outcome`: `kill` / `broken` / `timeout`). `/mcagi dump`
prints the count:

    mobs=6 players=1 squads=1 telemetry=2

That number is the cheapest liveness signal in the pack: it climbs when
squads commit, and a frozen counter means the loop stalled — check
`phase=` in the dump and `mcagi tail --errors` for fail-open op errors.

M5 consumes this log to decay the base weights of strats that produce
**boring deaths** (design/13): the mod learns which plays are spectacle
and which are attrition, and re-weights accordingly.