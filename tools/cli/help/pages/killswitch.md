# Kill switch

Per-strat on/off dials: `/mcagi strat <key> on|off`. Disabled strats are
invisible to the scorer — squads simply pick something else. Kill switches
only ever subtract: an unknown key stays **enabled** (fail-open doctrine,
design/14), so a typo can never accidentally disable real strats.

    mcagi> /mcagi strat dummy off
    mcagi> /mcagi dump
    killswitches: dummy        ← the dump lists every disabled key

Uses: A/B two strats on the same squad; freeze one family (creepers off →
no explosions) while observing the rest; reproduce a no-strat baseline.

Completions: `/mcagi strat ` + TAB lists all {{stratCount}} catalog keys;
after a key, TAB offers `on`/`off`.