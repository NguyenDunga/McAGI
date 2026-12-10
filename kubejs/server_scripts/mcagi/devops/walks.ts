/**
 * walks.ts — run/verify walk state (design/20 §6): the one-walk-at-a-time
 * state machine, the env binding, and the tick pump. Split from router.ts
 * (size rule). Pure: the env is injected from main/chat.ts, the tick from
 * the server-tick wiring — vitest drives full walks with zero game imports.
 */
import type { CommandResult } from "../main/commands.js";
import { SCENARIO_NAMES, scenarioByName } from "./scenarios.js";
import { advanceRun, beginRun, type VEnv, type VRun } from "./verify.js";

let env: VEnv | null = null;
let nowTick = 0;
let active: VRun | null = null;

/** Test seam: drop any in-flight walk and reset the clock. Production
 *  never calls this — server ticks always drive a walk to its report. */
export function resetWalks(): void {
    active = null;
    nowTick = 0;
}

/** Bound once at wiring time (main/chat.ts); null in pure tests. */
export function bindWalkEnv(e: VEnv): void {
    env = e;
}

/** Fed from the server-tick wiring; drives any in-flight walk. */
export function walkTick(tick: number): void {
    nowTick = tick;
    if (active !== null && env !== null && advanceRun(active, env, tick)) active = null;
}

export function walkBusy(): boolean {
    return active !== null;
}

export function walkNeeded(player: string): CommandResult | null {
    return player === ""
        ? { ok: false, lines: ["that subcommand needs a player source — run /mcagi in-game"] }
        : null;
}

export function walkCmd(name: string | undefined, quiet: boolean, player: string): CommandResult {
    const mode = quiet ? "verify" : "run";
    if (name === undefined) {
        return {
            ok: false,
            lines: [
                "usage: /mcagi " + mode + " <scenario> — available: " + SCENARIO_NAMES.join(", "),
            ],
        };
    }
    const s = scenarioByName(name);
    if (s === null) {
        return {
            ok: false,
            lines: ['no scenario "' + name + '" — available: ' + SCENARIO_NAMES.join(", ")],
        };
    }
    if (active !== null)
        return { ok: false, lines: ["busy: a walk is already running — wait for its summary"] };
    const noP = walkNeeded(player);
    if (noP !== null) return noP;
    if (env === null) return { ok: false, lines: ["verify engine not wired (dev env?)"] };
    active = beginRun(s, quiet, player, nowTick);
    const secs = Math.ceil((active.endTick - nowTick) / 20);
    return {
        ok: true,
        lines: [
            mode +
                ": " +
                s.name +
                " started — " +
                String(s.checks.length) +
                " checks · report in ~" +
                String(secs) +
                "s",
        ],
    };
}
