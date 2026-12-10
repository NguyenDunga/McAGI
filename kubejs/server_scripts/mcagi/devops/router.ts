/**
 * router.ts — operator-console subcommand dispatch (design/20). Pure:
 * subcommand + args + player name → CommandResult (+ vanilla `effects`
 * the wiring executes). Walk state lives in walks.ts; the only impure
 * parts are the injected env and the tick pump — bound from main/chat.ts.
 */
import type { CommandResult } from "../main/commands.js";
import {
    HOSTILE_MOBS,
    clearPlan,
    isHostileMob,
    prepPlan,
    resolvePlayer,
    spawnPlan,
} from "./actions.js";
import { captureView } from "./capture.js";
import { helpResult } from "./help.js";
import { SCENARIO_NAMES, scenarioByName } from "./scenarios.js";
import { bindWalkEnv, walkBusy, walkCmd, walkNeeded, walkTick } from "./walks.js";

export {
    bindWalkEnv as bindDevopsEnv,
    walkTick as devopsTick,
    walkBusy as devopsBusy,
    resetWalks as devopsReset,
} from "./walks.js";

export function devopsCommand(sub: string, args: string[], player: string): CommandResult | null {
    if (sub === "help") return helpResult(args[0] ?? "");
    if (sub === "spawn") return spawnCmd(args, player);
    if (sub === "prep") return prepCmd(player);
    if (sub === "clear")
        return {
            ok: true,
            lines: ["cleared leftover hostiles (worlds persist)"],
            effects: clearPlan(),
        };
    if (sub === "scenarios") return scenariosCmd();
    if (sub === "run") return walkCmd(args[0], false, player);
    if (sub === "verify") return walkCmd(args[0], true, player);
    if (sub === "errors") return errorsCmd(args[0]);
    return null;
}

function spawnCmd(args: string[], player: string): CommandResult {
    const mob = args[0] ?? "";
    if (!isHostileMob(mob)) {
        return {
            ok: false,
            lines: ["usage: /mcagi spawn <mob> [n] — mobs: " + HOSTILE_MOBS.join(", ")],
        };
    }
    const noP = walkNeeded(player);
    if (noP !== null) return noP;
    const n = args[1] !== undefined && Number.isFinite(Number(args[1])) ? Number(args[1]) : 1;
    const shown = String(Math.max(1, Math.min(32, Math.floor(n))));
    return {
        ok: true,
        lines: ["spawning " + shown + " " + mob + " around you"],
        effects: resolvePlayer(spawnPlan(mob, n), player),
    };
}

function prepCmd(player: string): CommandResult {
    const noP = walkNeeded(player);
    if (noP !== null) return noP;
    return {
        ok: true,
        lines: ["prep: night · no natural spawns · resistance V for 5m"],
        effects: resolvePlayer(prepPlan(), player),
    };
}

function scenariosCmd(): CommandResult {
    const lines = ["scenarios:"];
    for (const name of SCENARIO_NAMES) {
        const s = scenarioByName(name);
        if (s !== null)
            lines.push("  " + name + " — " + s.blurb + " (" + String(s.checks.length) + " checks)");
    }
    return { ok: true, lines };
}

function errorsCmd(nStr: string | undefined): CommandResult {
    const errs = captureView().errors();
    if (errs.length === 0)
        return { ok: true, lines: ["errors: none captured — ops seam is clean"] };
    const n = nStr !== undefined && Number.isFinite(Number(nStr)) ? Number(nStr) : 10;
    const tail = errs.slice(Math.max(0, errs.length - n));
    return {
        ok: true,
        lines: ["errors: last " + String(tail.length) + " of " + String(errs.length)].concat(tail),
    };
}
