# M5 Plans — Polish & Release

M5 (`design/08`): the pack stops being fair-weather and ships — telemetry
weight decay, adaptation loop, engagement map (multiplayer), tier-5 stress,
docs, release. Paired plan/test docs land beside each module as its WP
starts; this README is the index. Status ledger: `MILESTONES.md` (root).

**Entry:** M4.5 closed — all 40 strats executable; terrain warfare live;
every member family (including enderman pickup) proven.

## Work packages (order & dependencies)

| WP | Module | Plan doc (at WP start) | Delivers |
|---|---|---|---|
| WP1 | `telemetry/` (from `state.telemetryLog`) | `telemetry/telemetry.plan.md` | design/13: boring-death metric (fast kill + zero spectacle flags); effective weights `baseWeight × max(0.40, 0.95^streak)` — registry never mutated, decay applied at score time; M2's volley sync/spectacle flags start feeding it |
| WP2 | `adaptation/` | per-file plans (`observe`, `tags`, `bonus`, `duel` — specs exist as `.md`) | design/10 loop live: observe → decaying player tags (`ranged/shield/builder/pearl/…`) → dirty-mark → rate-limited immediate re-score (20t) → reactive quirks: skeleton peek duels + holds fire on `shieldTag`, enderman 2-block cover assist, shield rear-arc. **Triple volley fires for real here** (`tripleConfidence` fed by the tracking window) |
| WP3 | `brain/` engagement map | appended `brain.plan.md` | design/19: proximity clustering (single-linkage, `groupRadius` 20, rescan-only), focus/coverage targeting, pin deal/release, GroupBonus terms, split/box rules (`splitMinSquad` 4), refocus-on-focus-death (no dissolve while group lives); solo = singleton degenerate case |
| WP4 | tier-5 stress | appended `tick.plan.md` + arena | 12-mob squads within budget table (08); L1/brain/rescan/rescore clocks re-measured at scale; perf-gate **final verdict** → companion-mod hatch decision recorded in `MILESTONES.md` |
| WP5 | `main/` completion + docs | `main.plan.md` (exists) + root `README.md`, config docs | Real typings dump against `main.ts` (T2 unblock); `/mcagi` tree complete; player-facing README + config guide; M0 residue sweep (#8 AI-contention, #10 water, #11 live-fire recorded) |
| WP6 | release | — | Packaged modpack instance boots clean from zero; VERIFY #17/#18 two-client pass (second client, LAN); final `MILESTONES.md` close-out |

## Laws (must not break)

- No fairness layer ever sneaks in through adaptation (R3): quirks make the
  pack *better at being unfair*, never gentler.
- Telemetry decays weights at **score time** — the registry (and its
  append-only tie-break order) is immutable (11/13).
- Engagement work never touches the focus contract: `SquadState.target` stays
  the single vanilla-`setTarget` anchor; pins only spread pressure (19/03).

## Gate (release = all of these)

- [ ] `npm run build` ✓ · `npm test` ✓ (all suites; size rule).
- [ ] Every VERIFY item ✅ **or** fallback recorded (design/14 doctrine).
- [ ] Boring-death metric trending down in telemetry samples.
- [ ] Two-client engagement pass (#17) + solo regression (#18) observed.
- [ ] Tier-5 stress within budget table; hatch verdict recorded.
- [ ] Packaged instance boots clean; `MILESTONES.md` marked fully closed.