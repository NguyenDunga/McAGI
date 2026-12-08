# 00 — Overview

See `../OUTLINE.md` for the pitch, feature list, and decision index. This doc owns
*why* — the philosophy and constraints that the specs must never violate.

## Philosophy

**Spectacle over balance.** The pack exists to stage coordinated set plays —
arrow crossfires, launched teammates, detonated cover, boxed exits, funnel
corridors. Kills that look choreographed, never random. Vanilla cues (creeper
hiss, bow-draw, footfalls) are the only telegraphs; nothing is capped, nothing
is merciful.

**Vanilla-looking, not vanilla-limited.** Mobs keep their exact stats, gear, and
rendering — a player watching should see ordinary mobs doing impossible things.
The one sanctioned cheat (enderman `setBlock` building) is wrapped in strict
plausibility rules so it reads as "smart builder", not god-mode.

**Vanilla signatures are features, not friction.** Raw mob behaviors stay raw: a
primed creeper freezes and hisses — it never moves during or after the fuse; a watched
spider stays still; a skeleton draws before loosing. These quirks are both tells
and choreography anchors: strats position and defend around them, and a
stationary fuse is an *anchor* — squad members keep attacking so the player
stands next to the ticking creeper. Two corollaries: a **creeper never executes
movement tech** — it is inert ammunition, 100% vanilla-stationary from prime to
explode, and flinging one is *another mob's job* (ally strike + motion-at-
impact); and **every mob can jump on demand**, so squads parkour over terrain
instead of pathing around it, while creeper blasts double as vertical boosts
for allies. The spectacle comes from the squad play, not from making mobs do
things vanilla mobs never do.

**The loop makes variety.** The same squad re-scores and re-picks a strat after
every failure (terrain, deaths, player counters), so no two engagements play
alike. Boring deaths are filtered out statistically: strats whose average
outcome is "vanilla chase" get their weights decayed by telemetry (M5).

## Stack (what each piece buys us)

- **NeoForge** — the platform; server-side only, players need no mod. (Settled over Fabric after the library audit: Fabric KubeJS died above MC 1.20.1 — `design/17` §1/§7.)
- **KubeJS** — scripting runtime with full entity/level/block API + Java interop.
- **ProbeJS** — dumps complete TypeScript typings of the running game/KubeJS API;
  every field name and method is typed ground truth (no wiki archaeology, no NBT
  name gambling).
- **Result**: AI logic is ordinary typed TS — unit-testable (vitest), readable,
  and introspectable (we can *read* a mob's AI goals, not guess).

## Rules for these specs

1. OUTLINE decides *what*; `design/` decides *how*; code implements *how* —
   disputes resolve upward, never sideways.
2. Every spec is self-contained: no "see git history" required to implement.
3. Changing a settled decision = new line in OUTLINE's decision index + edit the
   owning doc. Docs never contradict OUTLINE.