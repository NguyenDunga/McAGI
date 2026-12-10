/**
 * chat.ts — the `/mcagi` wiring (design/20): parsing stays pure in
 * commands.ts; this file records every reply into the capture bus,
 * delivers to console + best-effort chat, executes `effects` (vanilla
 * commands, fail-open), and feeds the tick clock into the verify engine
 * (devops/). Split out of main.ts to respect the size rule.
 */
import { recordError, recordReply } from "../devops/capture.js";
import { bindDevopsEnv, devopsTick } from "../devops/router.js";
import { runCommand, type CommandResult } from "./commands.js";
import { runServerCommand } from "./ops.js";

declare var Java: { loadClass(fqn: string): any };

/** Fail-open console execution — every effect and scenario step runs here.
 * No `Server` global exists in this KubeJS build (canary-proven); the level
 * wrapper's runCommand runs as each player (permission 0), so effects ride
 * the server-console route via runServerCommand (permission 4). */
export function runConsole(cmd: string): void {
    try {
        runServerCommand(cmd);
    } catch (err) {
        recordError("[mcagi] effect failed: " + cmd + " — " + String(err));
    }
}

/** tellraw delivery for the verify runner's PASS/FAIL + echo lines. */
function tell(player: string, line: string): void {
    try {
        runServerCommand("tellraw " + player + " " + JSON.stringify(["", { text: line }]));
    } catch (err) {
        recordError("[mcagi] say failed: " + String(err));
    }
}

interface CtxLike {
    getInput(): string;
    getArgument(name: string, type: unknown): unknown;
    getSource(): unknown;
}

/** The commanding player's name; "" for a console source. 1.21.1's
 * CommandSourceStack has no getName() (canary-proven) — getTextName() is
 * the String route; the console source reads "Server". */
function sourcePlayer(ctx: CtxLike): string {
    try {
        const src = ctx.getSource() as { getTextName?(): string };
        if (src.getTextName !== undefined) {
            const name = src.getTextName();
            return name === "Server" ? "" : name;
        }
    } catch (e) {
        console.info("[mcagi] sourcePlayer threw: " + String(e));
    }
    return "";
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
        result = runCommand(input, sourcePlayer(ctx));
    } catch (err) {
        result = { lines: ["internal error: " + String(err)], ok: false };
    }
    recordReply(result.lines);
    for (const line of result.lines) console.info("[mcagi] " + line);
    deliverLines(ctx, result.lines);
    if (result.effects !== undefined) {
        for (const cmd of result.effects) runConsole(cmd);
    }
    return 1;
}

function deliverLines(ctx: CtxLike, lines: string[]): void {
    // line-by-line: vanilla clients sanitize/reject \n inside one component
    // (proven live — multi-line dump never reached chat, single-line usage did)
    try {
        const comp = Java.loadClass("net.minecraft.network.chat.Component");
        const source = ctx.getSource() as { sendSystemMessage(c: unknown): void };
        for (const line of lines) source.sendSystemMessage(comp.literal(line));
    } catch {
        /* console echo is the floor (design/14 fail-open) */
    }
}

export function registerMcagiCommand(): void {
    bindDevopsEnv({ execute: runConsole, say: tell });
    ServerEvents.commandRegistry((event) => {
        // Bare `/mcagi` → usage; everything else → full string into runCommand.
        const C = event.commands as unknown as {
            literal(name: string): {
                executes(cb: (ctx: CtxLike) => number): { then(child: unknown): unknown };
            };
            argument(
                name: string,
                type: unknown,
            ): { executes(cb: (ctx: CtxLike) => number): unknown };
        };
        // Brigadier directly: the library ships unobfuscated (stable FQNs) and
        // KubeJS's ArgumentTypeWrappers indirection proved unreliable (live).
        const st = Java.loadClass("com.mojang.brigadier.arguments.StringArgumentType");
        const literal = C.literal("mcagi").executes(mcagiReply);
        literal.then(C.argument("args", st.greedyString()).executes(mcagiReply));
        (event.register as unknown as (b: unknown) => unknown)(literal);
        console.info("[mcagi] /mcagi registered");
    });
}

/** Per-tick pump for in-flight run/verify walks (devops/verify.ts). */
export function mcagiTick(tick: number): void {
    devopsTick(tick);
}
