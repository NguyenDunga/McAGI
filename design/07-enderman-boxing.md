# 07 — Enderman: Boxing & Builder-Route (semi-cheat spec)

R5-22: `setblock`/clear allowed, but every placement must be **vanilla-plausible**:
only blocks on the vanilla enderman pickable whitelist (the
`minecraft:enderman_holdable` **block tag** — read at runtime, see below), only
within plausible reach of the enderman, and visually consistent with an enderman
having placed them.

## The whitelist = `minecraft:enderman_holdable` tag (corrected 2026-12-08)

**Ground truth is the block tag, not a hardcoded list.** Read it at runtime:
`level.getTagOrEmpty('minecraft:enderman_holdable')` (probe `v05` logs the
contents at boot). Never freeze the list into `config.ts` — tags move with
datapacks/vanilla updates.

Caveat **MC-155758**: endermen never pick up **non-collidable** blocks even
when tagged — when sampling whitelist blocks for placement tests, filter to
tagged ∩ collidable.

Reference snapshot (2026-12 wiki — **the tag wins on any conflict**):
Typical enderman-grabbable set (they pick from these when angry/idle):
`grass_block, dirt, coarse_dirt, podzol, mycelium, netherrack, warp_wart_block,
crimson_fungus(netherrack-like), sand, red_sand, gravel, terracotta (all
colors? — no: only normal + red? VERIFY), cobblestone, stone bricks, mossy
cobblestone, end_stone, bricks, nether_bricks, quartz_block, prismarine,
obsidian (no — endermen refuse? VERIFY), sandstone, cut_sand, bone_block,
magma, soul_sand, basalt, blackstone, calcite, deepslate, tuff, andesite,
diorite, granite, dirt_path, rooted_dirt, snow_block? (no)`.

Rule: brain only `setblock`s from **whitelist ∩ blocks actually present within
16 blocks of the enderman** (they can't place what isn't around — this also
makes terrain matter: desert = sand boxes, nether-ish = netherrack, cave =
stone). If whitelist-empty nearby → enderman falls back to vanilla behavior.

## Reach/plausibility rules (anti-teleport-geometry)

1. Placement cell must be within **4 blocks (euclidean) of the enderman's
   position** at placement time, or adjacent to a previously placed cell in
   the same plan (chains are fine — it "walks" the wall).
2. Only cells the enderman could physically reach from a standing position
   adjacent to the plan: no floating single blocks >1 above ground unless
   supported later in the same plan (build order: floor-ring → walls → roof).
3. Never place inside the player's hitbox or in water-source conflicts; never
   `setblock` anything that isn't air→whitelist (we only ADD, we don't erase
   player builds; `clear`-usage is limited to removing the *plan's own* blocks
   on teardown).
4. Rate limit: ≤1 placement per 4 ticks per enderman, each with vanilla
   `block.place` sound (free tell, R3-11) — reads as "building", not god-mode.

## Solo strat: `enderman_solo` — Boxing

Trigger: enderman unobserved (vanilla rule; crosshair check, 06-*.md), player
within 12, terrain has ≥8 whitelist blocks nearby.

**Pattern selection by terrain scan** (cached in squad `bonus`):
- `open` (field/plains): **full cage** 3×3×3 shell around player, one hidden
  seam (build order: seal exits first, roof last — original OUTLINE §4.3 rule,
  kept because it's *cruel but readable*).
- `wall` (against cliff/wall): **wall-off-exit** — seal the open sides only,
  leaving the natural wall as the "prison wall".
- `cave` (ceiling within 6): **ceiling dome** — roof the cave mouth so pillar
  / ender-pearl escapes are denied (pearls are items; player can still drink
  milk? no — boxing denies *spatial* escape; digging always works, that's the
  fairness we keep by design: real blocks, mineable out).
- `water/lava nearby`: **skip** (fluids break shells; avoid silly failures).

Build sequence (per plan): exits → sides → roof, each cell via plausibility
rules above; enderman L1-locked to *stay near* the plan area while building
(vanilla enderman teleport-aggro behavior still applies — if player looks,
plan suspends and enderman repositions via vanilla teleport).

**Counterplay preserved (by design, not by mercy):** dig out (real blocks),
steal held block (vanilla), look at enderman (vanilla), water. The strat's win
condition is *time*: boxing costs the player 5–15s of mining while the rest of
any squad repositions (that's the spectacle).

## Group rules (19 — multiplayer)

The player is often not alone. Two rules govern boxing against a group:

- **Box the focus only under coverage.** Boxing buys *time* — valid spectacle
  only while the squad holds the rest of the group. `boxCoverageGap` (19)
  scores this: a squad that cannot pin the group rescores toward lane/funnel
  strats instead of boxing into a rotation.
- **Split-box pattern.** New build: wall off the seam between the focus and
  their nearest ally — divide the group into duels the squad fights in its
  preferred order. Same plausibility rules (whitelist ∩ reach, rate limits,
  gaze deterrence); the seam wall is just another wall plan.

## Squad strat: `enderman_squad` — Builder route

Goal: not a cage — **shaping an approach corridor** toward the player.

1. Scan: find a line from enderman to player with ≥1 obstacle (wall, gap,
   water channel).
2. Plan: whitelist blocks to (a) bridge gaps, (b) step-pyramid over walls,
   (c) wall off *flanking* cells so the player can't circle.
3. Build under the cover of the front duo's aggro (bait-box, 05-*.md); player
   watching the zombies = enderman free to work (vanilla look rule satisfied
   *naturally* — the bait IS the mechanic).
4. Route terminates in a skeleton L2 lane or creeper prime zone (funnel
   continuation).

## Block pickup (extension — owned by 15 §4)

Placement is half of block manipulation. Endermen may also **take** blocks —
the vanilla carry behavior, under mirrored rules: whitelist ∩ 4-block reach,
≤1 pickup per 4t with the vanilla pickup sound, one block held at a time,
tracked in this doc's teardown ledger. Deterrence is absolute: observed → the
enderman drops the held block and suspends. Stolen blocks feed **reclamation**
(stripping a player structure to rebuild it as the squad's tomb/seal).
Obsidian/iron/chest-tier blocks are untouchable — that boundary is the fairness
the design keeps. Full rules: `15-terrain-warfare.md` §4.

## Failure modes handled

- Player mines through mid-build → plan detects placed-block count drop →
  switch to `wall` pattern (fewer blocks) or abort → regroup (04-*.md).
- Player looks at enderman >1s → suspend, vanilla deterrence takes over,
  strat step reports `broken` only if suspension >5s.
- Whitelist exhaustion nearby → fallback to solo vanilla enderman behavior.