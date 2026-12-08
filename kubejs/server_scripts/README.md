# kubejs/server_scripts/ — Design Summary

Server-side script scope. The pack is **server-side only** by design: players
joining a server with this pack installed need no client mod. Everything in this
folder runs on the server tick and drives vanilla mobs through KubeJS/Java
interop — nothing here touches client-only APIs.

## Contents

- `mcagi/` — the Insane Mobs brain (see `mcagi/README.md`). The only module in
  this folder.
- Any other KubeJS server scripts added later must respect the same rules:
  brain-only changes, vanilla entities only, no fairness enforcement.

## Execution model

- **Server tick (post)** — the phase-stagger scheduler in `mcagi/tick.ts` runs
  per-tick work for one `uid % 4` phase group at a time.
- **Entity join/leave/death** — registration into `state.mobs` and squad
  notification (re-strategize triggers).
- **Player join/quit + chat** — velocity sampling for ballistic prediction;
  the `/mcagi` command tree.
- Hot iteration uses `/kubejs reload`; event-wiring changes need a full restart.

## Typings contract

All game/KubeJS API names come from the ProbeJS typings dump (`typings/` at repo
root, git-ignored). Code in this folder must typecheck against them
(`npx tsgo --noEmit`); never guess field names.