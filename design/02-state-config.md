# 02 — State & Config

All mutable state lives in `state.ts` / `config.ts` and is declared exactly once.
No other module creates state. State is **runtime-only** (plain TS objects); a
server restart clears it — deliberate: combat AI state that resets on restart is
correct, and it removes every persistence bug class.

## Data model

```ts
// state.ts
export interface MobState {
  uid: number;                    // process-wide id; phase = uid % 4
  entity: ServerEntity;           // cached ref (never re-lookup in hot paths)
  variant: string;                // entity-type variant key ('adult' | 'baby' | …); set at join, never mutated
  squad: number;                  // squad id, -1 = unaffiliated
  role: Role | null;              // assigned at strat commit ('shield'|'range'|'demo'|'flank'|'utility'|null)
  techCd: Map<string, number>;    // per-tech cooldown remaining (ticks), keys = tech names
  busy: boolean;                  // mid-tech lock (e.g. creeper in flight) — choreography skips it
  lastSeenTarget: boolean;        // has LOS to squad focus (refreshed by brain LOS poll)
  assignee: Uuid | null;          // pinned player from the engagement map (19); null = acting on the squad focus
}

export type StratState = 'scoring' | 'executing' | 'regroup';

export interface SquadState {
  id: number;
  leader: Uuid;
  members: Uuid[];
  target: Uuid | null;            // FOCUS player (19): highest-threat group member anchoring geometry; null when dissolved
  group: Uuid[];                  // engagement-group snapshot, focus first (19); recomputed on rescore
  assignments: Map<Uuid, Uuid>;   // engagement map: mob uid → pinned player uid (19); redealt on rescore
  state: StratState;
  strat: string | null;           // registry key of committed strat
  step: number;                   // current step index
  stepTimer: number;              // ticks in current step (timeout → break)
  rescoreCd: number;
  scoreLast: number;              // style score of committed strat (debug/telemetry)
  bonus: TerrainBonus;            // cached terrain scan (below)
}

export interface TerrainBonus {   // recomputed on squad creation + strat commit only
  lavaNear: boolean;              // lava within 6 of target
  ledgeNear: boolean;             // height drop ≥3 within 6
  coverInLane: boolean;           // solid block between target and a ranged member
  openSky: boolean;               // no ceiling within 8 above target
  enclosed: boolean;              // cave-like (ceiling ≤6 everywhere nearby)
  crowd: number;                  // players within 8 of target
}

export const mobs   = new Map<Uuid, MobState>();
export const squads = new Map<number, SquadState>();
export const players = new Map<Uuid, PlayerState>();   // pos history → velocity, group id (19), tags (10)
```

## Invariants (brain.ts enforces; tests assert)

1. `squad.members ⊆ mobs.keys()` — dead/left mobs are removed immediately, and
   removal triggers the commit loop's break check (04-*.md).
2. Every squad has exactly one leader; leader death → leadership passes to
   lowest-uid surviving member (or squad dissolves).
3. A mob belongs to ≤1 squad; unaffiliated mobs have `squad = -1`.
4. `strat != null` ⇒ `state == 'executing'`; a committed strat's `required`
   members all alive, else the step runner reports break.

## Config (`config.ts`)

```ts
export interface Config {
  enabled: boolean;
  tier: 1|2|3|4|5;
  squadCap: number;             // default 6 — hard max coordinated mobs per squad
  cohesionRadius: number;       // default 20.0 — blocks
  groupRadius: number;          // default 20.0 — engagement clustering radius (19)
  splitMinSquad: number;        // default 4 — squads smaller than this never spread pins (19)
  reactionTicks: number;        // L1 latency floor (tier preset; 12 → 1 across tiers)
  cooldownMult: number;         // tech cooldown multiplier (1.6 → 0.4)
  rescoreInterval: number;      // ticks (20; tier 5 = 10)
  rescanInterval: number;       // ticks between global squad re-detection (40)
  maxNudgeSpeed: number;        // velocity-tech speed cap, blocks/tick (0.15)
  predictWindow: number;        // continuous tracking ticks required for triple volley (40)
  strats: Record<string, boolean>;  // per-strat kill switches (see 05-*.md keys)
}

export const TIER_PRESETS: Record<1|2|3|4|5, Partial<Config>> = {
  1: { squadCap: 3,  reactionTicks: 12, cooldownMult: 1.6 },  // "spicy"
  2: { squadCap: 4,  reactionTicks: 8,  cooldownMult: 1.3 },
  3: { squadCap: 6,  reactionTicks: 5,  cooldownMult: 1.0 },  // default
  4: { squadCap: 8,  reactionTicks: 3,  cooldownMult: 0.7, /* charged creepers on */ },
  5: { squadCap: 12, reactionTicks: 1,  cooldownMult: 0.4, rescoreInterval: 10 },
};
```

Tier presets set knobs only — there are no fairness knobs to preset (no caps,
no mercy rules exist by design).

## Commands (`/mcagi`, the only config UX)

| Command | Does |
|---|---|
| `/mcagi tier <1-5>` | apply tier preset (merged over current config) |
| `/mcagi config <key> <value>` | set any knob (typed, validated) |
| `/mcagi strat <key> <on|off>` | toggle a strat kill switch |
| `/mcagi dump` | pretty-print config + live squad states to chat/log |
| `/mcagi reload` | re-read nothing (state is TS) — restart-safe no-op, kept for parity |
| `/mcagi schema` | machine-readable capability dump (`schema v1` / `subs:` / `tiers:` / `keys:` / `strats:`, chunked ≤240 chars) — the console's drift contract (20 §3); format-locked by `main/commands.test.ts` + `devops/help.test.ts` |
| `/mcagi help [topic]` | in-game operator manual — overview + 11 topic pages, live values injected from the registries (20 §4) |
| `/mcagi spawn <mob> [n]` · `prep` · `clear` | arena macros: summon hostiles at the caller / night + no spawns + resistance / clear leftovers (20 §3) |
| `/mcagi scenarios` · `run <name>` · `verify <name>` | acceptance walks: list / broadcast timeline / PASS-FAIL report in chat (20 §6) |
| `/mcagi errors [n]` | last n fail-open errors from the capture bus (20 §5) |

## Telemetry (`state.ts`, M5 hook)

Every strat commit appends `{ strat, score, outcome: 'kill'|'broken'|'timeout',
durationTicks }` to an in-memory log; `/mcagi dump` prints aggregates. M5 uses
this to decay base weights of strats that produce boring deaths.