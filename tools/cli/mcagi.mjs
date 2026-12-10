#!/usr/bin/env node
// mcagi — operator CLI for the Insane Mobs pack (design/20). `mcagi help`.
import { existsSync } from "node:fs";
import { openSession } from "./lib/session.mjs";
import { startRepl } from "./repl.mjs";
import { FALLBACK, fetchSchema } from "./transport/schema.mjs";
import { liveVars, render } from "./help/index.mjs";
import { tailFile } from "./lib/tail.mjs";
import { BOOT_LOG, LIVE_LOG } from "./lib/paths.mjs";
import { clearHostiles, oneShot, prep, spawnMobs } from "./lib/actions.mjs";
import { runScenario } from "./lib/runner.mjs";

const [cmd, ...rest] = process.argv.slice(2);

async function repl(mode) {
    let session;
    try {
        session = await openSession({ mode, onServerLine: (l) => process.stdout.write(l + "\n") });
    } catch (e) {
        console.error("mcagi: " + e.message);
        console.error('hint: start the server first, or use `mcagi boot`');
        return;
    }
    const schema = await fetchSchema(session);
    console.log(`mcagi — ${session.kind} session · ${schema.strats.length} strats · type "help"`);
    startRepl(session, schema);
}

async function withSession(fn) {
    let session;
    try {
        session = await openSession({ mode: "attach" });
    } catch (e) {
        console.error("mcagi: " + e.message);
        console.error('hint: start the server first, or use `mcagi boot`');
        process.exitCode = 1;
        return;
    }
    try {
        await fn(session, await fetchSchema(session));
    } finally {
        await session.close();
    }
}

function tailCli(args) {
    const path = args.includes("--boot") ? BOOT_LOG : LIVE_LOG;
    if (!existsSync(path)) {
        console.error("mcagi tail: no log at " + path);
        process.exitCode = 1;
        return;
    }
    const presets = args.filter((a) => a === "--mcagi" || a === "--errors").map((a) => a.slice(2));
    const gi = args.indexOf("--grep");
    console.log("mcagi tail " + path + " — ctrl-c to stop");
    const t = tailFile(path, { presets, grep: gi >= 0 ? args[gi + 1] : null, fromStart: args.includes("--from-start"), onLine: (l) => console.log(l) });
    process.on("SIGINT", () => { t.stop(); process.exit(0); });
}

switch (cmd) {
    case undefined:
        await repl("attach");
        break;
    case "boot":
        await repl("boot");
        break;
    case "help":
        console.log(render(rest[0] ?? "overview", liveVars(FALLBACK)));
        break;
    case "-c":
    case "--cmd": {
        const text = rest.join(" ");
        if (!text) { console.error('usage: mcagi -c "<command>"'); break; }
        await withSession(async (s) => {
            const lines = await oneShot(s, text);
            for (const l of lines) console.log(l);
            if (lines.length === 0) console.log("(no chat reply — command ran server-side)");
        });
        break;
    }
    case "tail":
        tailCli(rest);
        break;
    case "spawn":
        await withSession(async (s) => console.log(await spawnMobs(s, rest[0], rest[1])));
        break;
    case "prep":
        await withSession(prep);
        break;
    case "clear":
        await withSession(clearHostiles);
        break;
    case "run":
    case "verify": {
        const scenarioName = rest[0];
        if (!scenarioName) {
            console.error(`usage: mcagi ${cmd} <scenario> — available: scenarios/`);
            process.exitCode = 1;
            break;
        }
        let scenario;
        try {
            scenario = await import(`./scenarios/${scenarioName}.mjs`);
        } catch {
            console.error(`mcagi: no scenario "${scenarioName}" — see tools/cli/scenarios/`);
            process.exitCode = 1;
            break;
        }
        const res = await runScenario(scenario, { mode: "boot", quiet: cmd === "verify" });
        process.exitCode = res.fail > 0 ? 1 : 0;
        break;
    }
    default:
        console.error(`mcagi: unknown command "${cmd}" — try \`mcagi help\``);
        process.exitCode = 1;
}