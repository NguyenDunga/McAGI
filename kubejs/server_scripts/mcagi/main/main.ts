/**
 * main.ts — the only KubeJS-touching wiring file (design/01 §Entrypoints).
 * Routes events into the pure modules; owns no logic — the world-read
 * adapters live in world.ts, registration in registry.ts, ops in ops.ts,
 * the `/mcagi` command wiring in chat.ts (parsing → devops router).
 *
 * Deploy: `npm run bundle` compiles this tree into ONE plain-JS file
 * (.server/kubejs/server_scripts/mcagi.js). The pinned KubeJS runs raw JS
 * in Rhino — ProbeJS is typings-only; there is no in-game TS runtime.
 * Wiring changes need a full server restart (/kubejs reload does not
 * re-register event hooks).
 */
import {
    mobs,
    players,
    squads,
    sampleVelocity,
    type PlayerState,
    type Uuid,
} from "../state/state.js";
import { current } from "../config/config.js";
import { nextTick, runTick } from "../tick/tick.js";
import { runBrainPass } from "../brain/index.js";
import { STRATS } from "../strat/index.js";
import { buildOps, anyBoundLevel, playerEntityOf, type EntityHandle } from "./ops.js";
import { noteFuseDeath } from "./ops-l5.js";
import { makeProbe } from "./probe.js";
import { currentTick } from "../tick/tick.js";
import {
    registerMob,
    registerPlayer,
    unregisterMob,
    unregisterPlayer,
    uuidOf,
    posOf,
} from "./registry.js";
import { rescanWithWorld } from "./world.js";
import { mcagiTick, registerMcagiCommand } from "./chat.js";

declare var Java: { loadClass(fqn: string): any };

/** Test/arena seam — hung off globalThis because the pinned Rhino runs
 * scripts STRICT (undeclared assignment throws; proven live). */
interface McagiSeam {
    mobs: typeof mobs;
    squads: typeof squads;
    players: typeof players;
    config: typeof current;
}

const ops = buildOps();
const probe = makeProbe(anyBoundLevel);

EntityEvents.spawned((event) => registerMob(event.getEntity() as unknown as EntityHandle));
EntityEvents.death((event) => {
    const ent = event.getEntity() as unknown as EntityHandle;
    const uuid = uuidOf(ent);
    const m = mobs.get(uuid);
    if (m !== undefined) noteFuseDeath(m.uid, currentTick()); // M3 ±2t arrival gate
    unregisterMob(uuid);
});
PlayerEvents.loggedIn((event) => registerPlayer(event.getEntity() as unknown as EntityHandle));
PlayerEvents.loggedOut((event) =>
    unregisterPlayer(uuidOf(event.getEntity() as unknown as EntityHandle)),
);

ServerEvents.tick(() => {
    const tick = nextTick();
    const playerEntries: [Uuid, PlayerState][] = [];
    players.forEach((p, uuid) => playerEntries.push([uuid, p])); // no iterator protocol (Rhino)
    for (const [uuid, p] of playerEntries) {
        const ent = playerEntityOf(uuid);
        if (ent !== undefined && !ent.isRemoved()) {
            p.pos = posOf(ent);
            sampleVelocity(p);
        }
    }
    runTick(tick, {
        cfg: current,
        brainPass: (phase) => runBrainPass(phase, tick, current, ops, probe),
        rescan: rescanWithWorld,
        l1Pass: () => {}, // M2 owns L1 primitives (plans/M2) — vanilla chase in M1
        rescoreDue: () => {}, // the loop's scoringPass owns re-scoring in M1
    });
    mcagiTick(tick); // pumps in-flight /mcagi run|verify walks (design/20)
});

(globalThis as unknown as { mcagi: McagiSeam }).mcagi = { mobs, squads, players, config: current };
registerMcagiCommand();
console.info("[mcagi] main.ts wired — catalog=" + String(STRATS.length) + " strats, ops=M1–M3 seam, probe=live");
