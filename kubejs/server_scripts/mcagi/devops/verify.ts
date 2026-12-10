/**
 * verify.ts — tick-driven scenario engine (design/20 §7). Steps anchor to
 * the start tick; each executes as a server command at its offset. Checks
 * evaluate against the capture bus after a settle window. `run` echoes
 * every step to chat; `verify` reports only PASS/FAIL + a summary line.
 * Pure: the env is injected, so vitest drives a full walk with no server.
 * Doctrine inherited from the CLI runner: never auto-retry a command —
 * one send, one expect, report the miss.
 */
import { captureView, clearCapture, type CaptureView } from "./capture.js";

export interface VStep {
    /** seconds after the walk starts */
    t: number;
    cmd: string;
}

export interface VCheck {
    name: string;
    ok(view: CaptureView): boolean;
    detail?(view: CaptureView): string;
}

export interface VScenario {
    name: string;
    blurb: string;
    steps: VStep[];
    checks: VCheck[];
}

/** What the engine needs from the world: run a console command, say a line
 *  to the walk's player (tellraw — the wiring owns delivery). */
export interface VEnv {
    execute(cmd: string): void;
    say(player: string, line: string): void;
}

const TICKS_PER_SECOND = 20;
const SETTLE_SECONDS = 8;

export interface VRun {
    s: VScenario;
    quiet: boolean;
    player: string;
    startTick: number;
    idx: number;
    endTick: number;
}

export function lastStepSecond(s: VScenario): number {
    let max = 0;
    for (const st of s.steps) if (st.t > max) max = st.t;
    return max;
}

export function beginRun(s: VScenario, quiet: boolean, player: string, startTick: number): VRun {
    clearCapture();
    return {
        s,
        quiet,
        player,
        startTick,
        idx: 0,
        endTick: startTick + (lastStepSecond(s) + SETTLE_SECONDS) * TICKS_PER_SECOND,
    };
}

/** Advance the walk. Returns true when the report was emitted (run over). */
export function advanceRun(run: VRun, env: VEnv, tick: number): boolean {
    const steps = run.s.steps;
    while (
        run.idx < steps.length &&
        run.startTick + (steps[run.idx] as VStep).t * TICKS_PER_SECOND <= tick
    ) {
        const st = steps[run.idx] as VStep;
        const cmd = st.cmd.split("{player}").join(run.player);
        if (!run.quiet && run.player !== "") env.say(run.player, "→ " + st.cmd);
        env.execute(cmd);
        run.idx++;
    }
    if (tick < run.endTick) return false;
    report(run, env);
    return true;
}

function report(run: VRun, env: VEnv): void {
    const view = captureView();
    let pass = 0;
    for (const c of run.s.checks) {
        const ok = c.ok(view);
        if (ok) pass++;
        let line = (ok ? "PASS" : "FAIL") + " — " + c.name;
        if (c.detail !== undefined) line += " · " + c.detail(view);
        env.say(run.player, line);
    }
    env.say(
        run.player,
        "===== " +
            run.s.name +
            ": " +
            String(pass) +
            "/" +
            String(run.s.checks.length) +
            " checks passed =====",
    );
}
