/**
 * router.test.ts — operator-console dispatch end-to-end through the pure
 * runCommand entry (design/20). Fake env records executes/says; devopsTick
 * drives walks. No game imports anywhere.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { clearCapture, recordError, recordReply } from "./capture.js";
import { runCommand } from "../main/commands.js";
import { resetConfig } from "../config/config.js";
import type { VEnv } from "./verify.js";
import { bindDevopsEnv, devopsBusy, devopsCommand, devopsReset, devopsTick } from "./router.js";

function fakeEnv() {
    const executed: string[] = [];
    const said: string[] = [];
    const env: VEnv = {
        execute: (cmd) => void executed.push(cmd),
        say: (player, line) => void said.push(player + ": " + line),
    };
    return { env, executed, said };
}

let f: ReturnType<typeof fakeEnv>;

beforeEach(() => {
    clearCapture();
    resetConfig();
    devopsReset(); // no walk survives from a previous test
    f = fakeEnv();
    bindDevopsEnv(f.env);
});

describe("help / scenarios / errors", () => {
    it("help renders the overview and a topic", () => {
        expect(runCommand("mcagi help").ok).toBe(true);
        expect(runCommand("mcagi help squad").lines.join(" ")).toContain("squadCap");
        expect(runCommand("mcagi help nope").ok).toBe(false);
    });
    it("scenarios lists both shipped walks", () => {
        const res = runCommand("mcagi scenarios");
        expect(res.lines.join("\n")).toContain("m1-commands");
    });
    it("errors reports captured fail-open lines", () => {
        expect(runCommand("mcagi errors").lines[0]).toContain("none captured");
        recordError("[mcagi] op failed (fail-open): boom");
        expect(runCommand("mcagi errors").lines.join("\n")).toContain("boom");
    });
});

describe("spawn / prep / clear", () => {
    it("spawn builds player-resolved effects and rejects unknown mobs", () => {
        const ok = runCommand("mcagi spawn zombie 3", "Steve");
        expect(ok.ok).toBe(true);
        expect(ok.effects).toHaveLength(3);
        expect(ok.effects?.[0]).toContain("at Steve");
        expect(runCommand("mcagi spawn cow 1", "Steve").ok).toBe(false);
    });
    it("player-scoped subs refuse a console source", () => {
        expect(runCommand("mcagi prep").ok).toBe(false);
        expect(runCommand("mcagi spawn zombie 1").ok).toBe(false);
    });
    it("clear needs no player and kills all five types", () => {
        const res = runCommand("mcagi clear", "Steve");
        expect(res.ok).toBe(true);
        expect(res.effects).toHaveLength(5);
    });
});

describe("verify walk", () => {
    it("rejects unknown/missing scenarios and refuses to overlap", () => {
        expect(runCommand("mcagi verify").ok).toBe(false);
        expect(runCommand("mcagi verify nope", "Steve").ok).toBe(false);
        expect(runCommand("mcagi verify m1", "Steve").ok).toBe(true);
        expect(devopsBusy()).toBe(true);
        expect(runCommand("mcagi verify m1", "Steve").ok).toBe(false); // busy
    });
    it("drives the full m1 walk: steps execute, report lands, walk ends", () => {
        runCommand("mcagi verify m1", "Steve");
        recordReply([
            "mobs=6 players=1 squads=1",
            "mobs=6 players=1 squads=1 phase=executing strat=zombie_zombie",
            "killswitches: dummy",
            "mobs=0 players=1 squads=0",
        ]);
        for (let t = 0; t <= 40 * 20; t += 20) devopsTick(t);
        expect(
            f.executed.some((c) => c === "execute at Steve run summon minecraft:zombie ~2 ~ ~"),
        ).toBe(true);
        expect(f.executed).toContain("mcagi dump");
        expect(f.executed).toContain("mcagi strat dummy off");
        expect(devopsBusy()).toBe(false);
        const summary = f.said.find((s) => s.includes("checks passed"));
        expect(summary).toBeDefined();
        expect(summary).toContain("6/6"); // all checks fed above → all pass
    });
    it("quiet verify does not echo steps; run does", () => {
        runCommand("mcagi verify m1-commands", "Steve");
        for (let t = 0; t <= 30 * 20; t += 20) devopsTick(t);
        expect(f.said.some((s) => s.includes("→"))).toBe(false);
        runCommand("mcagi run m1-commands", "Steve");
        devopsTick(1000);
        expect(f.said.some((s) => s.includes("→ mcagi tier 4"))).toBe(true);
    });
});

describe("devopsCommand contract", () => {
    it("returns null for non-devops subs (commands.ts keeps them)", () => {
        expect(devopsCommand("tier", ["3"], "Steve")).toBeNull();
        expect(devopsCommand("dump", [], "Steve")).toBeNull();
    });
});
