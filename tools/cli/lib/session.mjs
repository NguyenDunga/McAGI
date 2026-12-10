// session.mjs — unified transport: boot (console+bot) or attach (bot only).
// boot  = CLI owns the server process: console for world control, bot for
//         in-game observation (the proven bot-run topology).
// attach = bot joins a running server; world commands go through the bot
//          and need it OPed (ops.json) — documented, never assumed.
import { attachBot } from "../transport/bot.mjs";
import { bootServer } from "../transport/console.mjs";
import { BOOT_LOG, LIVE_LOG } from "./paths.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function openSession({ mode = "attach", host, port, onServerLine } = {}) {
    if (mode === "boot") return bootSession(onServerLine);
    const bot = attachBot({ host, port });
    await bot.spawned();
    return unify({
        kind: "attach", bot, send: bot.send, chats: bot.chats, onChat: bot.onChat,
        consoleLines: [], opFailed: () => false, logPath: LIVE_LOG,
        close: async () => bot.quit(),
    });
}

async function bootSession(onServerLine) {
    const consoleT = bootServer({ onLine: onServerLine ?? (() => {}) });
    await new Promise((res) => consoleT.onDone(res));
    const bot = attachBot();
    await bot.spawned();
    return unify({
        kind: "boot", bot, send: consoleT.send, chats: bot.chats, onChat: bot.onChat,
        consoleLines: consoleT.consoleLines, opFailed: () => consoleT.opFailed,
        logPath: BOOT_LOG,
        close: async () => { bot.quit(); consoleT.stop(); await sleep(300); },
    });
}

function unify(parts) {
    return { ...parts, as: parts.bot.send }; // `as` = always the player source
}