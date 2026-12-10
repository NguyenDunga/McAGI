// bot.mjs — mineflayer transport: the proven real-player channel (20 §2).
import mineflayer from "mineflayer";
import { BOT_NAME } from "../lib/paths.mjs";

// KubeJS fires custom payloads at login; NeoForge REFUSES to send a payload
// to a client that never registered the channel (live-proven: kicked with
// invalid_player_data). Registration = minecraft:register DURING the
// configuration phase (3rd arg custom=true). Re-enumerate this list from
// the KubeJS jar (dev/latvian/mods/kubejs/net/*Payload) on version bumps.
export const KUBEJS_CHANNELS = [
    "kubejs:sync_server_data", "kubejs:sync_stages", "kubejs:add_stage",
    "kubejs:remove_stage", "kubejs:display_client_errors",
    "kubejs:display_server_errors", "kubejs:first_click",
    "kubejs:reload_startup_scripts", "kubejs:send_data_from_server",
    "kubejs:send_data_from_client", "kubejs:notification",
    "kubejs:set_active_post_shader", "kubejs:webserver_update_json",
    "kubejs:webserver_update_nbt",
];

export function attachBot(opts = {}) {
    const { host = "127.0.0.1", port = 25565, username = BOT_NAME, version = "1.21.1" } = opts;
    const bot = mineflayer.createBot({ host, port, username, version });
    const chats = [];
    const chatCbs = [];
    bot._client.on("state", (state) => {
        if (state !== "configuration") return;
        for (const ch of KUBEJS_CHANNELS) {
            try {
                bot._client.registerChannel(ch, null, true);
            } catch {
                /* already known — registration is idempotent */
            }
        }
    });
    bot.on("messagestr", (msg) => {
        chats.push(msg);
        for (const cb of chatCbs) cb(msg);
    });
    bot.on("kicked", (r) => console.error("[bot] kicked: " + JSON.stringify(r)));
    return {
        bot,
        chats,
        send: (cmd) => bot.chat(cmd.startsWith("/") ? cmd : "/" + cmd),
        onChat: (cb) => {
            chatCbs.push(cb);
            return () => chatCbs.splice(chatCbs.indexOf(cb), 1);
        },
        spawned: () =>
            new Promise((res, rej) => {
                if (bot.entity) return res(bot.entity.position);
                const onSpawn = () => { bot.off("error", onErr); res(bot.entity.position); };
                const onErr = (e) => { bot.off("spawn", onSpawn); rej(new Error("bot: " + e.message)); };
                bot.once("spawn", onSpawn);
                bot.once("error", onErr);
                setTimeout(() => rej(new Error("bot spawn timeout (30s)")), 30000);
            }),
        quit: (reason) => bot.quit(reason ?? "mcagi cli"),
    };
}