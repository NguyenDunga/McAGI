/**
 * main.ts — the only KubeJS-touching wiring file (design/01 §Entrypoints).
 * Routes events into the pure modules; owns no logic — the world-read
 * adapters live in world.ts, registration in registry.ts, ops in ops.ts.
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
import { buildOps, playerEntityOf, type EntityHandle } from "./ops.js";
import { registerMob, registerPlayer, unregisterMob, unregisterPlayer, uuidOf, posOf } from "./registry.js";
import { rescanWithWorld } from "./world.js";
import { runCommand, type CommandResult } from "./commands.js";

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

EntityEvents.spawned((event) => registerMob(event.getEntity() as unknown as EntityHandle));
EntityEvents.death((event) => unregisterMob(uuidOf(event.getEntity() as unknown as EntityHandle)));
PlayerEvents.loggedIn((event) => registerPlayer(event.getEntity() as unknown as EntityHandle));
PlayerEvents.loggedOut((event) => unregisterPlayer(uuidOf(event.getEntity() as unknown as EntityHandle)));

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
        brainPass: (phase) => runBrainPass(phase, tick, current, ops),
        rescan: rescanWithWorld,
        l1Pass: () => {}, // M2 owns L1 primitives (plans/M2) — vanilla chase in M1
        rescoreDue: () => {}, // the loop's scoringPass owns re-scoring in M1
    });
});

/** `/mcagi …` — Brigadier hands back the raw input string; commands.ts owns
 *  all parsing (pure). Delivery: console echo is the floor, sendSystemMessage
 *  is best-effort (design/14 fail-open). */
interface CtxLike {
    getInput(): string;
    getArgument(name: string, type: unknown): unknown;
    getSource(): unknown;
}

function mcagiReply(ctx: CtxLike): number {
    // executes-context getInput() is empty on this stack (proven live) —
    // the greedy argument carries the whole remainder.
    let input = ctx.getInput();
    try {
        const rest = ctx.getArgument("args", Java.loadClass("java.lang.String"));
        // interop returns a wrapped java.lang.String (typeof "object") — coerce
        if (rest !== undefined && rest !== null) input = String(rest);
    } catch {
        /* bare /mcagi has no args → usage via runCommand("") */
    }
    let result: CommandResult;
    try {
        result = runCommand(input);
    } catch (err) {
        result = { lines: ["internal error: " + String(err)], ok: false };
    }
    for (const line of result.lines) console.info("[mcagi] " + line);
    // line-by-line: vanilla clients sanitize/reject \n inside one component
    // (proven live — multi-line dump never reached chat, single-line usage did)
    try {
        const comp = Java.loadClass("net.minecraft.network.chat.Component");
        const source = ctx.getSource() as { sendSystemMessage(c: unknown): void };
        for (const line of result.lines) source.sendSystemMessage(comp.literal(line));
    } catch {
        /* console echo is the floor (design/14 fail-open) */
    }
    return 1;
}

ServerEvents.commandRegistry((event) => {
    // Bare `/mcagi` → usage; everything else → full string into runCommand.
    // Structural casts: the dump's generic overloads fight `as never` (TS2769).
    const C = event.commands as unknown as {
        literal(name: string): { executes(cb: (ctx: CtxLike) => number): { then(child: unknown): unknown } };
        argument(name: string, type: unknown): { executes(cb: (ctx: CtxLike) => number): unknown };
    };
    // Brigadier directly: the library ships unobfuscated (stable FQNs) and
    // KubeJS's ArgumentTypeWrappers indirection proved unreliable (live).
    const st = Java.loadClass("com.mojang.brigadier.arguments.StringArgumentType");
    const greedy = st.greedyString();
    const literal = C.literal("mcagi").executes(mcagiReply);
    literal.then(C.argument("args", greedy).executes(mcagiReply));
    (event.register as unknown as (b: unknown) => unknown)(literal);
    console.info("[mcagi] /mcagi registered");
});

(globalThis as unknown as { mcagi: McagiSeam }).mcagi = { mobs, squads, players, config: current };
console.info("[mcagi] main.ts wired — catalog=" + String(STRATS.length) + " strats, ops=M1-seam");