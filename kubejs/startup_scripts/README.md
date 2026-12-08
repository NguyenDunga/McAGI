# kubejs/startup_scripts/ — Design Summary

**Reserved — intentionally empty in v1.**

Startup scripts run at script-load time and are the place for registrations
(custom items, blocks, tags, datamaps). The Insane Mobs pack registers
*nothing*: it is brain-only over vanilla entities (hard rule R2 — no custom
entities, no custom content). This folder exists to document that boundary.

If that ever changes (e.g. the companion-mod perf hatch, or datapack
utilities), registrations belong here — never in server scripts.