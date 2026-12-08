# rotation.ts — L3: Rotation / facing

`lookAt(mob, point)` — aim and facing control. Wraps `entity.lookAt` /
`setYRot` / `setXRot` (yaw = `-atan2(dx, dz)`, pitch from `dy / horizontal`).

## Behavior

- **Delta batching** — only write when the rotation delta exceeds 2°; rotation
  is a client-sync field and per-tick spam is the perf trap to avoid.
- **Human-error spread** — ±1.5° at tiers 1–2 so aim reads imperfect at low
  tiers; exact at tiers 4–5.

Used as the setup beat for L2 (look ≥1 tick before shooting) and for keeping
melee mobs *facing* the player's velocity vector so vanilla swings land with
style. Pure of strategy: aims, never decides why.