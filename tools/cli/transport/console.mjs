// console.mjs — boot-mode transport: own the server process (design/20 §2).
import { spawn } from "node:child_process";
import { createWriteStream, existsSync, readFileSync, writeFileSync } from "node:fs";
import { BOOT_LOG, JAVA, SERVER_ARGS, SERVER_DIR, BOT_NAME } from "../lib/paths.mjs";

// Boot mode needs the bot to be OP or world commands (/summon, /effect …)
// fail silently from the player source. ops.json is name-based offline.
function ensureBotOp() {
    const file = SERVER_DIR + "ops.json";
    const ops = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
    if (ops.some((o) => o.name === BOT_NAME)) return;
    ops.push({
        uuid: "00000000-0000-4000-8000-000000000b07",
        name: BOT_NAME,
        level: 4,
        bypassesPlayerLimit: false,
    });
    writeFileSync(file, JSON.stringify(ops, null, 2));
}

export function bootServer({ onLine } = {}) {
    ensureBotOp();
    const child = spawn(JAVA, SERVER_ARGS, { cwd: SERVER_DIR, stdio: ["pipe", "pipe", "pipe"] });
    const log = createWriteStream(BOOT_LOG);
    const consoleLines = [];
    let bootDone = false;
    let opFailed = false;
    let doneCb = null;
    const pump = (d) => {
        const s = d.toString();
        log.write(s);
        for (const line of s.split("\n")) {
            if (line.includes("[mcagi]")) consoleLines.push(line);
            if (line.includes("op failed")) opFailed = true;
            if (onLine) onLine(line);
        }
        if (!bootDone && /Done \(/.test(s)) {
            bootDone = true;
            if (doneCb) doneCb();
        }
    };
    child.stdout.on("data", pump);
    child.stderr.on("data", (d) => log.write(d.toString()));
    return {
        consoleLines,
        get opFailed() { return opFailed; },
        send: (cmd) => { if (child.stdin.writable) child.stdin.write(cmd + "\n"); },
        onDone: (cb) => { doneCb = cb; if (bootDone) cb(); },
        stop: () => child.kill("SIGTERM"),
    };
}