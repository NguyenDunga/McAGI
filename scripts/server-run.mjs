// scripts/server-run.mjs — dev server supervisor for .server/.
// Spawns the NeoForge server with the portable JDK (.jdk/), wires real
// stdio pipes, appends output to .server/server-console.log, and forwards
// every new line of .server/console.cmd to the server console stdin.
// Usage: node scripts/server-run.mjs   (run in background; stop = "stop" in console.cmd)
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, statSync, writeFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const SERVER = ROOT + ".server";
const JDK = ROOT + ".jdk/jdk-21.0.13.1+2/bin/java.exe";
const LOG = SERVER + "/server-console.log";
const CMD = SERVER + "/console.cmd";

if (!existsSync(CMD)) writeFileSync(CMD, "");
let offset = existsSync(CMD) ? statSync(CMD).size : 0;

const child = spawn(
    JDK,
    ["-Xmx4G", "@user_jvm_args.txt", "@libraries/net/neoforged/neoforge/21.1.268/win_args.txt", "nogui"],
    { cwd: SERVER, stdio: ["pipe", "pipe", "pipe"] },
);
const log = (chunk) => appendFileSync(LOG, chunk);
child.stdout.on("data", log);
child.stderr.on("data", log);
child.on("exit", (code) => {
    log(`\n[server-run] java exited code=${code}\n`);
    process.exit(code ?? 0);
});

setInterval(() => {
    const size = statSync(CMD).size;
    if (size < offset) offset = 0; // file was truncated/replaced
    if (size === offset) return;
    const buf = readFileSync(CMD);
    const text = buf.toString("utf8", offset, size);
    offset = size;
    for (const line of text.split(/\r?\n/)) if (line.trim() !== "") child.stdin.write(line + "\n");
}, 250);