# 16 — Strat Expansion v1.2 (Siege Keys & Triple Forms)

Catalog v1.1 (05) is 32 strats that assume *fair terrain*. `15-terrain-warfare.md`
gives the squad siege tools; this doc spends them: **8 new composition keys**
(32 → **40**) plus step-level upgrades to six existing strats. No brain/tick/
state changes beyond 15's `StructureProbe`/`ReachClass` additions.

Registry rules unchanged (11/strat-README): one file per key, appended to the
registry (tie-break stability), kill switch per key, steps obey 12's lifecycle.

---

## New keys — triple forms (the "everything at once" pressure)

### `zombie_zombie_zombie` — *Pincer Mill*
Roles: `['shield','shield','shield']` (two shields degrade: third accepts any).
1. Three zombies take 120° approach lanes (STEERED arcs, 09) — the player is
   herded in a **rotating pincer**: whichever side is faced, another is closing.
2. Alternating body-blocks with staggered knockback (anvil law, 05) spin the
   player's position around the squad centroid — open ground disappears.
3. Terrain hook: `ledgeNear`/`lavaNear` — the mill's outer arc *is* the
   herding wheel; knockback finishes over the edge.
Broken if two lose LOS >2s. `reachFit`: melee strats excluded at
`plunge/sealed` (15 §3) — the mill only runs where bodies can reach.

### `skeleton_skeleton_skeleton` — *Rolling Barrage*
Roles: `['range','range','range']`.
1. Three skeletons take staggered heights/angles (orbit + parkour kit);
   volley cooldowns staggered ⅓·40·cooldownMult apart — **zero dead time**:
   at any moment one is drawing, one is loosing, one is repositioning.
2. **Plunging fire** (15 §7) whenever `roofAbove`/`coverInLane`: high arcs
   over the cover into the structure — the player cannot roof-camp.
3. Triple-volleys fire per-skeleton on long tracking windows; the three
   post-dodge arrows converge from different angles — dodging one arc's dodge
   lands you in another's.
Broken if all lose LOS >2s (vanilla); losing one degrades to
`skeleton_skeleton` geometry via regroup.

### `spider_spider_spider` — *Triple Web*
Roles: `['flank','flank','flank']`.
1. Three spiders take **120° orbit slots at r=2** (Twin Wrap geometry scaled)
   — the wrap has no gaps: every escape bearing has a web on it.
2. Gaze-freeze rhythm rotates: only the watched spider freezes; the other two
   advance in its window (05 `spider_spider` law, triangled).
3. Leaps alternate between all three — staggered contact from three sides;
   a player who commits to one gets the other two.
4. Siege interplay (15 §6 rung 3): when the squad seals `doorCells`, spiders
   take **leap slots on the seams** — digging out meets three spiders.
Broken if two lose contact >3s.

### `creeper_creeper_creeper` — *Fuse Triangle*
Roles: `['demo','demo','demo']`. Zero launchers — pure inert law.
1. Three creepers approach from opposite bearings (L1 + VANILLA policy) and
   prime at **staggered fuse lengths (35/45/55t)** around the player's position
   — a triangle of hissing fuses with no safe bearing.
2. Each detonation is also a **demolition event** (15 §2): blasts open the
   structure around the triangle, so later fuses have clearer plunge lines —
   the fuse ring eats its own cover.
3. Stagger play (as `creeper_creeper`): the player commits away from the
   shortest fuse; the longest detonates behind. No launcher ever touches one.
Broken if any creeper dies pre-prime.

## New keys — siege forms (15's ladder, armed)

### `skeleton_creeper_creeper` — *Demolition Team*
Roles: `['range','demo','demo']`.
1. Skeleton pins with suppression volleys (double; plunge when covered) —
   pressure keeps the player **near the wall the squad chose to kill**.
2. **Chain breach** (15 §2): creeper A primes at a `breachable` face, freezes
   *at the face*, detonates → mouth; creeper B primes at successive depth or
   the opposite face mid-settle.
3. When mouth cells flip to air (probe-watched, same phase): skeleton takes
   the **plunging lane into the room**; either creeper's remaining fuse or a
   zombie-free finisher — here the *second* fuse detonates at the mouth as the
   player steps through it (blast at the doorway = trapdoor by architecture).
Broken if skeleton dies or both creepers die pre-detonation. `reachFit`:
runs at any ReachClass — fire rungs work at `plunge`, bodies at `walk`.

### `spider_creeper_creeper` — *No Safe Side*
Roles: `['flank','demo','demo']`.
1. Spiders wrap and hold (wrap **is** the anchor, 05 `spider_creeper` law).
2. Two creepers prime at **opposite sides of the wrap center** (staggered
   40/50t) — frozen, hissing on two bearings. The player faces one; the wrap
   re-centers them toward the other.
3. Panic-retreat from either hiss is met by spider leaps re-centering on the
   *other* fuse — the wrap is the metronome of a two-blast pincer.
4. Structure variant: if `StructureProbe.kind='house'`, fuses prime against
   two wall faces instead of at the center — breach + pin in one strat.
Broken if a spider dies pre-prime or either creeper dies pre-detonation.

### `zombie_creeper_creeper` — *Sapper Pair*
Roles: `['shield','demo','demo']`. The breach-mouth funnel, armed.
1. Creeper A primes (fuse 40t) and freezes; the **zombie is the launcher** —
   melee strike + motion-at-impact (`flingCreeper`, 03) hurls it **into a
   `breachable` wall face**: a directed breach, not a ground burst.
2. Creeper B primes frozen at the **far side of the expected mouth** — the
   blast through the wall and B's fuse overlap on the same lane.
3. **Funnel step** (15 §2 timing law): the moment mouth cells read air, the
   zombie (blast-boosted back up by vanilla knockback — 03 L5) charges
   *through* the mouth; the player on the wrong side of a funnel meets a
   shield zombie in a doorway made of explosion.
4. Terrain: `enclosed`/`house` boost this strat; open field devalues it
   (no wall to breach — regroup scores `zombie_creeper` launch instead).
Broken if zombie dies pre-strike or creeper A dies pre-impact.

### `enderman_spider` — *Sealed Web*
Roles: `['utility','flank']`. Anti-camp ladder rungs 2+3 as one strat.
1. Spider wrap pins the player (or the player's structure mouth).
2. Enderman, unobserved (baited by wrap pressure + any squad front), executes
   **seal-out** (15 §6): `doorCells` sealed from outside under full 07 rules;
   with `builderTag` active it may **reclaim** (15 §4) — stealing the wall
   blocks it seals *with*, house-by-house.
3. Sealed seams get spider leap slots; the player's only exits are the ones
   the squad guards. Digging out works (07 fairness) — into a web.
Broken if enderman dies or suspension >5s (07), or spider dies pre-seal.

---

## Step-level upgrades to existing strats (no new keys)

| Strat | Upgrade (owned by 15/16) |
|---|---|
| `skeleton_creeper` | Gains the **chain-breach loop**: repeat point-breach → line-clear until `coverInLane` clears, then free volley (15 §2 rungs 2–3). Airburst path unchanged. |
| `enderman_solo` / `enderman_zombie` | `doorCells` sealing added to box plans; **reclamation** available when the target structure is player-built (`builderTag`) — tomb blocks stolen from the tomb's own wall (15 §4). |
| `zombie_skeleton` | Lane-block re-routes **through breach mouths** when `StructureProbe` shows one open (funnel law, 15 §2 rung 4). |
| `spider_creeper` | Wrap center prefers a **breach mouth** when one exists — the fuse sits where the player must run (16 siege forms). |
| `full_squad` | Finisher gains a fourth terrain option: `house/tower` → **Demolition** finisher (chain breach + plunge + seal, 15 §6 ladder). |
| `creeper` (solo) | Cornered-fallback law extended: at `StructureProbe.kind='house'` a solo creeper prefers a face-adjacent prime (breach) over a body prime. |

## Registry & config

- 8 new keys appended to `strat/index.ts` after the v1.1 entries (tie-break
  order preserved for old strats — 11 naming law).
- Kill switches: `config.strats` gains the 8 keys automatically (same shape).
- No new config knobs beyond 15's (`StructureProbe`, soft-block list,
  reachability budget).

## Tests (extends 08/15 lists)

- `tests/scoring.md`: siegeValue/plungeValue/reachFit math; wastedFuses on
  `breachable=false`; reachMismatch penalty (not ban).
- `tests/commit-loop.md`: chain-breach step loop terminates (no infinite
  breach on stone); funnel advance on mouth-flip; seal-out skip when
  `doorCells` empty.
- `tests/plausibility.md`: pickup rules — whitelist ∩ reach ∩ rate limit,
  held ledger, deterrence drop, single-block carry.
- New suite `tests/reachability.md` (planned): ReachClass solver over
  synthetic terrain profiles — cheapest-reaching-class ordering; `sealed`
  detection; no-cheat law (no class may require teleport).

## VERIFY additions

None beyond 15's #13–#15 — the siege proofs live there:

- **#13** enderman pickup/reclamation interop (15 §4)
- **#14** explosion carve vs structures — mouth-cell probe fit, stone-tier
  survival, charged delta (15 §1–2; this doc's `breachable` list depends on it)
- **#15** plunging-fire trajectories (15 §7; Rolling Barrage / Demolition Team)
