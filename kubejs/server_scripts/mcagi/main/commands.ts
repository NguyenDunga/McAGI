/**
 * commands.ts — pure `/mcagi` parsing + reply lines (main.md). No KubeJS
 * imports: chat.ts owns delivery + effect execution. `dump` pretty-prints
 * config + live squad states. Operator-console subs (help/spawn/prep/
 * clear/run/verify/errors/scenarios) dispatch to devops/router.ts (20).
 */
import { applyTier, current, set, setStrat } from "../config/config.js";
import { devopsCommand } from "../devops/router.js";
import { byKey } from "../strat/index.js";
import { mobs, players, squads, telemetryLog } from "../state/state.js";
import { schemaLines } from "./schema.js";

export interface CommandResult {
    lines: string[];
    ok: boolean;
    /** Vanilla commands run after delivery (design/20 §6); built by
     *  devops/router.ts, executed fail-open by main/chat.ts. */
    effects?: string[];
}

export function runCommand(input: string, player = ""): CommandResult {
    const parts = input.trim().split(/\s+/);
    if (parts[0] === "mcagi" || parts[0] === "/mcagi") parts.shift();
    const sub = parts.shift() ?? "";
    if (sub === "tier") return tierCmd(parts[0]);
    if (sub === "config") return configCmd(parts[0], parts[1]);
    if (sub === "strat") return stratCmd(parts[0], parts[1]);
    if (sub === "dump") return { lines: dumpLines(), ok: true };
    if (sub === "schema") return { lines: schemaLines(), ok: true };
    if (sub === "reload") {
        return { lines: ["reload: no-op parity — wiring changes need a restart"], ok: true };
    }
    const dev = devopsCommand(sub, parts, player);
    if (dev !== null) return dev;
    const usage =
        "usage: /mcagi tier|config|strat|dump|reload|schema" +
        "|help|spawn|prep|clear|scenarios|run|verify|errors";
    return { lines: [usage], ok: false };
}

function asNumber(v: string | undefined): number {
    return v !== undefined && Number.isFinite(Number(v)) ? Number(v) : NaN;
}

function tierCmd(v: string | undefined): CommandResult {
    if (!applyTier(asNumber(v)))
        return { lines: ["tier: expected 1-5, got " + String(v)], ok: false };
    return { lines: ["tier " + String(v) + " applied"], ok: true };
}

function configCmd(k: string | undefined, v: string | undefined): CommandResult {
    if (k === undefined || v === undefined) {
        return { lines: ["usage: /mcagi config <key> <value>"], ok: false };
    }
    const value: unknown =
        v === "true" ? true : v === "false" ? false : Number.isFinite(Number(v)) ? Number(v) : v;
    if (!set(k, value)) return { lines: ["config: rejected " + k + "=" + v], ok: false };
    return { lines: ["config " + k + " = " + v], ok: true };
}

function stratCmd(k: string | undefined, on: string | undefined): CommandResult {
    if (k === undefined || (on !== "on" && on !== "off") || byKey(k) === null) {
        return { lines: ["usage: /mcagi strat <key> on|off"], ok: false };
    }
    setStrat(k, on === "on");
    return { lines: ["strat " + k + " " + String(on)], ok: true };
}

function dumpLines(): string[] {
    const c = current;
    const lines = [
        "enabled=" +
            String(c.enabled) +
            " tier=" +
            String(c.tier) +
            " squadCap=" +
            String(c.squadCap) +
            " reaction=" +
            String(c.reactionTicks) +
            " cdMult=" +
            String(c.cooldownMult) +
            " rescore=" +
            String(c.rescoreInterval) +
            " rescan=" +
            String(c.rescanInterval),
        "mobs=" +
            String(mobs.size) +
            " players=" +
            String(players.size) +
            " squads=" +
            String(squads.size) +
            " telemetry=" +
            String(telemetryLog.length),
    ];
    const off = Object.entries(c.strats)
        .filter(([, v]) => v === false)
        .map(([k]) => k);
    if (off.length > 0) lines.push("killswitches: " + off.join(", "));
    squads.forEach((s) => lines.push(squadLine(s.id, s))); // no iterator protocol (Rhino)
    return lines;
}

function squadLine(id: number, s: typeof squads extends Map<number, infer S> ? S : never): string {
    const leader = mobs.get(s.leader);
    const strat = s.stratKey !== null ? byKey(s.stratKey) : null;
    return (
        "squad#" +
        String(id) +
        " leader=" +
        (leader !== undefined ? "uid" + String(leader.uid) : "?") +
        " members=" +
        String(s.members.length) +
        " phase=" +
        s.phase +
        " strat=" +
        String(s.stratKey) +
        " step=" +
        String(s.stepIndex) +
        "/" +
        String(strat?.steps.length ?? "?") +
        " stepTick=" +
        String(s.stepTick) +
        " rescoreCd=" +
        String(s.rescoreCd) +
        " score=" +
        String(s.lastScore)
    );
}
