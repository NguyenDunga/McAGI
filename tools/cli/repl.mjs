// repl.mjs — interactive REPL: history + context-aware tab completion (20 §4).
import readline from "node:readline";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { MOBS } from "./transport/schema.mjs";
import { TOPICS, liveVars, render } from "./help/index.mjs";
import { clearHostiles, prep, spawnMobs } from "./lib/actions.mjs";

const HISTORY = join(homedir(), ".mcagi-history");
const FIRST_WORD = ["help", "spawn", "prep", "clear", "quit", "/mcagi", "stop", "time", "gamerule", "give", "tp", "kill", "say"];

function completer(schema) {
    return (line) => {
        const frag = /(\S*)$/.exec(line)?.[1] ?? "";
        const w = line.trim().split(/\s+/);
        let pool = FIRST_WORD;
        if (w[0] === "/mcagi" || w[0] === "mcagi") {
            if (w.length <= 2) pool = schema.subs;
            else if (w[1] === "config" && w.length === 3) pool = schema.keys;
            else if (w[1] === "tier" && w.length === 3) pool = schema.tiers.map(String);
            else if (w[1] === "strat" && w.length === 3) pool = schema.strats;
            else if (w[1] === "strat" && w.length === 4) pool = ["on", "off"];
        } else if (w[0] === "help") pool = TOPICS;
        else if (w[0] === "spawn") pool = MOBS;
        else if (w.length > 1) pool = [];
        return [pool.filter((x) => x.startsWith(frag)), frag];
    };
}

export function startRepl(session, schema) {
    let hist = [];
    try {
        hist = readFileSync(HISTORY, "utf8").split("\n").filter(Boolean);
    } catch {
        /* first run */
    }
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
        prompt: "mcagi> ",
        history: hist,
        completer: completer(schema),
    });
    rl.on("line", (raw) => {
        void handle(rl, session, schema, raw.trim());
    });
    rl.on("close", () => {
        try {
            writeFileSync(HISTORY, hist.join("\n") + "\n");
        } catch {
            /* best effort */
        }
        process.exit(0);
    });
    rl.prompt();
}

async function handle(rl, session, schema, line) {
    try {
        if (line === "") return rl.prompt();
        if (line === "quit" || line === "exit") return rl.close();
        if (line === "help" || line.startsWith("help ")) {
            console.log(render(line.slice(4).trim(), liveVars(schema)));
            return rl.prompt();
        }
        if (line === "prep") return void console.log(await prep(session)), rl.prompt();
        if (line === "clear") return void console.log(await clearHostiles(session)), rl.prompt();
        const sp = /^spawn (\w+)(?: (\d+))?$/.exec(line);
        if (sp) return void console.log(await spawnMobs(session, sp[1], sp[2])), rl.prompt();
        const tag = session.kind === "boot" ? "[console]" : "[bot]";
        console.log(`→ ${tag} ${line}`);
        session.send(line.replace(/^\//, ""));
    } catch (e) {
        console.error("mcagi: " + e.message);
    }
    rl.prompt();
}