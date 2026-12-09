# config.test.md — `tests/config.test.ts`

**Tests:** `config.ts` only. Every test starts with `resetConfig()`.

## Cases

**Defaults** — after reset: `squadCap` 6, `cohesionRadius` 20,
`rescanInterval` 40, `rescoreInterval` 20, `predictWindow` 40, `enabled` true.

**Tiers** — `applyTier(t)` t=1..5: preset knobs applied, absent knobs
unchanged; `reactionTicks` and `cooldownMult` monotonic decreasing across
tiers; tier 5 `rescoreInterval` = 10; invalid tier (0, 6, 1.5) rejected,
config untouched.

**Validated setters** — `set('squadCap', 8)` → true + applied;
`set('squadCap', -1)`, `set('cohesionRadius', 'abc')`, `set('nope', 1)` →
false + unchanged.

**Kill switches** — unknown strat key ⇒ `isStratEnabled` true (fail-open);
`setStrat('dummy', false)` → off, `true` → on; `resetConfig()` restores all.
