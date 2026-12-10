# Ops seam & fail-open

Every game-world effect — targeting, motion, arrows, fuses, blocks — goes
through one narrow seam: `EntityOps`, implemented in `main/ops.ts`. The
brain never touches game APIs directly. That is what keeps the unit suite
honest (pure logic, no game) and the mod brain-only: never mob stats,
never effects, never inventory.

Every op call is guarded **fail-open**: if a game call throws, the error
is logged and the squad continues. A bad frame can never crash the tick or
deadlock a squad (design/14):

    [mcagi] op failed (fail-open): <real underlying error>

Two live-proven traps encoded in that line: KubeJS `console.error` accepts
exactly ONE argument (the logger stringifies), and 1.21.1
`Entity.setDeltaMovement` takes only a `Vec3` — motion is set through the
entity's own `getDeltaMovement().add(...)` instance because Rhino cannot
construct Java values.

If you ever see `op failed`, `mcagi tail --errors` shows the cause with
context. Ops errors are the failure class this project actually produces;
everything else in the log is usually noise.