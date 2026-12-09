// McAGI M1 bot runner — automated REAL-PLAYER acceptance, no human needed.
// Boots the pinned-stack server, a mineflayer bot joins as a genuine player
// (real PlayerEvents.loggedIn, real position mobs can detect), the console
// drives the world, the bot reads its own chat (broadcast proof) and we
// assert the full loop: squads form around the bot → strat commits →
// ops clean → bot leaves → loggedOut + dissolve.
// Usage (any cwd): npm run bot-test  — 9/9 expected.
import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { fileURLToPath } from "node:url";
import mineflayer from "mineflayer";

const SERVER_DIR = fileURLToPath(new URL("../.server/", import.meta.url));
const JAVA = SERVER_DIR + "jdk/jdk-21.0.13.1+2/bin/java.exe";
const ARGS = ["@user_jvm_args.txt", "@libraries/net/neoforged/neoforge/21.1.199/win_args.txt", "nogui"];
const BOT = "mcagi-bot";

const results = [];
const check = (name, ok, detail = "") => {
    results.push({ name, ok, detail });
    console.log(`[bot] ${ok ? "PASS" : "FAIL"} — ${name}${detail ? " · " + detail : ""}`);
};

const child = spawn(JAVA, ARGS, { cwd: SERVER_DIR, stdio: ["pipe", "pipe", "pipe"] });
const log = createWriteStream(SERVER_DIR + "server.log");
let bootDone = false;
let sawOpFailed = false;
const consoleLines = []; // every [mcagi] line the server printed

function send(cmd) {
    if (child.stdin.writable) {
        console.log(`[runner] > ${cmd}`);
        child.stdin.write(cmd + "\n");
    }
}
function later(sec, fn) {
    setTimeout(fn, sec * 1000);
}

child.stdout.on("data", (d) => {
    const s = d.toString();
    log.write(s);
    for (const line of s.split("\n")) {
        if (line.includes("[mcagi]")) consoleLines.push(line);
        if (line.includes("op failed")) sawOpFailed = true;
    }
    if (!bootDone && /Done \(/.test(s)) {
        bootDone = true;
        console.log("[runner] SERVER DONE — connecting bot");
        startBot();
    }
});
child.stderr.on("data", (d) => log.write(d.toString()));
child.on("exit", (code) => {
    console.log(`[runner] SERVER EXIT code=${code}`);
    log.end();
    summarize();
    process.exit(code ?? 0);
});
later(180, () => {
    console.log("[runner] TIMEOUT — killing");
    child.kill("SIGKILL");
});

// ---- bot + scripted acceptance walk (times anchored to bot spawn) ----
const chats = [];
function startBot() {
    const bot = mineflayer.createBot({ host: "127.0.0.1", port: 25565, username: BOT, version: "1.21.1" });
    // debug: log chat-family packets (name unknown until first contact)
    bot._client.on("packet", (p) => {
        const name = p?.metadata?.name ?? p?.name ?? "?";
        if (/chat|message/i.test(String(name))) console.log("[bot] chat packet: " + String(name));
    });
    // KubeJS fires custom payloads at login; the server REFUSES to send a
    // payload to a client that never registered the channel (proven live:
    // "Payload kubejs:sync_server_data may not be sent" → invalid_player_data).
    // Registration = a minecraft:register packet DURING the configuration
    // phase (3rd arg custom=true writes it; 1.20.5+ moved register to config).
    // Full server→client channel set, enumerated from the KubeJS jar's
    // dev/latvian/mods/kubejs/net/*Payload classes + KubeJSNet constant pool.
    const KUBEJS_CHANNELS = [
        "kubejs:sync_server_data", "kubejs:sync_stages", "kubejs:add_stage",
        "kubejs:remove_stage", "kubejs:display_client_errors",
        "kubejs:display_server_errors", "kubejs:first_click",
        "kubejs:reload_startup_scripts", "kubejs:send_data_from_server",
        "kubejs:send_data_from_client", "kubejs:notification",
        "kubejs:set_active_post_shader", "kubejs:webserver_update_json",
        "kubejs:webserver_update_nbt",
    ];
    bot._client.on("state", (newState) => {
        if (newState !== "configuration") return;
        for (const ch of KUBEJS_CHANNELS) {
            try {
                bot._client.registerChannel(ch, null, true);
            } catch (e) {
                console.log(`[bot] channel ${ch} reg failed: ${e.message}`);
            }
        }
        console.log("[bot] kubejs channels registered in configuration phase");
    });
    bot.on("messagestr", (msg) => chats.push(msg));
    bot.on("kicked", (r) => console.log("[bot] kicked: " + JSON.stringify(r)));
    bot.on("error", (e) => console.log("[bot] error: " + e.message));
    let health = 20;
    bot.on("health", () => { health = bot.health; });
    bot.once("spawn", () => {
        console.log(`[bot] spawned at ${JSON.stringify(bot.entity.position)}`);
        walk(bot, () => health);
    });
}

function dumpHas(re) {
    return consoleLines.some((l) => re.test(l));
}

function walk(bot, getHealth) {
    later(2, () => {
        send("time set night");
        send("gamerule doMobSpawning false");
        // worlds persist between runs — clear leftover hostiles from prior runs
        send("kill @e[type=minecraft:zombie]");
        send("kill @e[type=minecraft:skeleton]");
        send(`effect give ${BOT} minecraft:resistance 300 4`); // observe, don't die
    });
    later(4, () => {
        for (let i = 0; i < 6; i++) send(`execute at ${BOT} run summon minecraft:zombie ~2 ~ ~`);
    });
    later(10, () => send("mcagi dump")); // squads around the real player
    later(16, () => {
        send("mcagi dump"); // console-source path (console gets the lines)
        // broadcast path: the BOT runs the command — its source is the player,
        // so sendSystemMessage lines must come back as chat to the bot itself
        bot.chat("/mcagi dump");
    });
    later(22, () => send("mcagi strat dummy off"));
    later(24, () => send("mcagi dump")); // killswitch visible
    later(30, () => {
        bot.quit("acceptance done");
        console.log("[bot] quit — loggedOut window");
    });
    later(36, () => send("mcagi dump")); // players=0, squads dissolved
    later(42, () => {
        // ---- assertions ----
        check("loggedIn → players=1", dumpHas(/mobs=\d+ players=1/));
        check("squad forms around real player", dumpHas(/players=1 squads=[1-9]/));
        check("dummy strat commits", /phase=executing/.test(consoleLines.join("\n")) &&
            consoleLines.some((l) => /strat=[a-z_]+/.test(l) && /phase=executing/.test(l)),
            (consoleLines.find((l) => /strat=/.test(l)) ?? "no strat line").slice(-90));
        check("killswitch line", dumpHas(/killswitches: dummy/));
        check("chat broadcast reached bot", chats.some((c) => /mobs=\d+ players=1/.test(c)),
            `${chats.length} chat msgs`);
        check("bot saw detail lines", chats.some((c) => /enabled=true tier=/.test(c)));
        check("ops clean (no op failed)", !sawOpFailed);
        check("loggedOut → players=0", dumpHas(/players=0/));
        check("squad dissolved after target left", consoleLines.filter((l) => /mobs=\d+ players=0/.test(l))
            .some((l) => /squads=0/.test(l)));
        console.log(`[bot] health trajectory ended at ${getHealth()}`);
        send("stop");
    });
}

function summarize() {
    const pass = results.filter((r) => r.ok).length;
    console.log(`[bot] ===== ${pass}/${results.length} checks passed =====`);
    for (const r of results) if (!r.ok) console.log(`[bot] MISSING: ${r.name} ${r.detail}`);
}
