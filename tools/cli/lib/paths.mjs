// paths.mjs — the one place that knows where the pinned stack lives (20 §9).
import { fileURLToPath } from "node:url";

export const REPO = fileURLToPath(new URL("../../../", import.meta.url));
export const SERVER_DIR = REPO + ".server/";
export const JAVA = SERVER_DIR + "jdk/jdk-21.0.13.1+2/bin/java.exe";
export const SERVER_ARGS = [
    "@user_jvm_args.txt",
    "@libraries/net/neoforged/neoforge/21.1.199/win_args.txt",
    "nogui",
];
export const BOT_NAME = "mcagi-bot";
export const BOOT_LOG = SERVER_DIR + "server.log";
export const LIVE_LOG = SERVER_DIR + "logs/latest.log";