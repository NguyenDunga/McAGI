# climb.ts — Wall climbing (spiders only)

The one climbing entry point in the pack. Design law: **the catalog assists
placement; physics stays vanilla.**

## Caller

`wallClimb(spider, targetFace, opts)` —

1. Validate perch/face candidates within 8 blocks (probe-based: wall face
   present, headroom clear, no fluid) before committing.
2. Only then issue the L1 re-lock toward the face — the vanilla spider climb
   does the actual movement, untouched.
3. **Freeze-aware:** never issues movement intent while the spider is
   gaze-frozen (player-rotation dot product vs spider facing) — the vanilla
   freeze is a rhythm the strats exploit, never a conflict they fight.

## Scope

- Spiders only. Every other mob that meets a wall uses the `parkour.ts` route
  around it, or the caller gets a failure report.
- No ledge-grab hacks, no wall-climb for zombies — anything beyond the vanilla
  climb stops reading as vanilla and is banned.