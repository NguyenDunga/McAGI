# reclaim.test.md — pickup/reclamation suite (M4.5 WP3)

1:1 with `reclaim.test.ts`. Pure ledger + plan logic; `resetReclaim()`
between cases.

- **canPickup — whitelist ∩ reach**: dirt (whitelisted) yes; obsidian
  (refused tier) no; unknown id no; boundary distance 4 yes, 5 no;
  `PICKUP_REACH === 4` locked.
- **held ledger**: take records cell/block/tick; second take while
  carrying fails (one block at a time); rate window < 4t refuses, = 4t
  allows; dropHeld returns the block, clears the ledger, idempotent.
- **reclaimPlan**: nearest-first ordering (input order irrelevant),
  whitelist-filtered through the port (obsidian refused), empty wall list
  ⇒ empty plan, all-refused ⇒ empty plan.