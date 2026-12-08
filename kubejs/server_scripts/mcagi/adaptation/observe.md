# observe.ts — Observation capture

The sensors. Converts raw KubeJS events and per-tick reads into `TagEvent`s —
the only file that touches game event APIs for adaptation.

## Sources

| Observation | Hook | Emits |
|---|---|---|
| bow/crossbow fired; projectile spawn | projectile event | `ranged` (action) |
| bow held in main hand | held-item sample (players pass) | `ranged` (held) |
| sword/axe held; melee swing landed | held-item / damage event | `melee` |
| shield raised (use animation / blocked hit) | use/block event | `shield` |
| player placed ≥3 blocks (window) | block-place event | `builder` |
| ender pearl thrown / teleport observed | projectile/teleport event | `pearl` |
| golden/enchanted apple consumed | item-consume event | `gapple` |

Exact hook names come from the ProbeJS typings dump (VERIFY #11) — never
guessed.

## Budget

- Held-item sampled **once per tick** inside the existing players pass
  (VERIFY #12) — no extra iteration.
- Event handlers are O(1) per event; no loops over players in hot paths.
- Reads stay observable-facts-only: held/main hand, events, position. No
  inventory peeking beyond that (R1).