# Config

Every behavioral knob, settable live via `/mcagi config <key> <value>`.
Typed + validated: unknown keys and bad values are rejected and the config
is left untouched. {{keyCount}} keys:

| Key | Default | What it does |
|---|---|---|
| `enabled` | true | master switch — false dissolves all squads; mobs go vanilla |
| `tier` | 3 | current preset (see `help tier`) |
| `squadCap` | 6 | max members per squad |
| `cohesionRadius` | 20 | blocks within which a mob joins a squad |
| `groupRadius` | 20 | multiplayer engagement grouping (design/19) |
| `splitMinSquad` | 4 | min squad size for group splitting |
| `reactionTicks` | 5 | delay before reacting to a target |
| `cooldownMult` | 1.0 | attack-cadence multiplier |
| `rescoreInterval` | 20 | ticks between scoring passes |
| `rescanInterval` | 40 | ticks between detection scans |
| `maxNudgeSpeed` | 0.15 | per-tick velocity-correction cap (L4 motion) |
| `predictWindow` | 40 | ballistics prediction horizon (ticks) |
| `jumpPower` | 0.42 | on-demand jump strength (parkour kit) |
| `stuckTicks` | 6 | divergence window that trips stuck-break |
| `obstacleScanDepth` | 2 | parkour probe depth |
| `slotTolerance` | 0.5 | orbit-slot arrival tolerance (blocks) |

    mcagi> /mcagi config squadCap 2   ← squads re-form ≤2 on next rescan
    mcagi> /mcagi config squadCap -1  ← rejected (values must be > 0)

Autocomplete knows every key: type `/mcagi config ` then TAB.