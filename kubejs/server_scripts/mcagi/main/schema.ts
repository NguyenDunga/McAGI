/**
 * schema.ts — machine-readable `/mcagi schema` reply (design/20 §3).
 * The capability contract of the in-game operator console: `keys:`/`strats:`
 * chunks are concatenated by parsers, so the list can chunk freely under
 * the 256-char chat-component limit. Format locked by main/commands.test.ts
 * + devops/help.test.ts — a change here must update design/20 in lockstep.
 * Pure data; ES5-safe (index loops, no iterator protocol — Rhino bundle).
 */
import { CONFIG_KEYS, TIERS } from "../config/config.js";
import { STRATS } from "../strat/index.js";

export const SCHEMA_VERSION = "v1";

/** Token list split into `prefix: a b c` lines of ≤ width chars. */
function chunked(prefix: string, tokens: readonly string[], width = 200): string[] {
    const lines: string[] = [];
    let cur = prefix + ": ";
    for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i] as string;
        if (cur.length + t.length + 1 > width && cur !== prefix + ": ") {
            lines.push(cur);
            cur = prefix + ": ";
        }
        cur += (cur === prefix + ": " ? "" : " ") + t;
    }
    if (cur !== prefix + ": ") lines.push(cur);
    return lines;
}

export function schemaLines(): string[] {
    const head = [
        "schema " + SCHEMA_VERSION,
        "subs: tier config strat dump reload schema help spawn prep clear scenarios run verify errors",
        "tiers: " + TIERS.join(" "),
    ];
    const stratKeys: string[] = [];
    STRATS.forEach((s) => stratKeys.push(s.key)); // no iterator protocol (Rhino)
    return head.concat(chunked("keys", CONFIG_KEYS), chunked("strats", stratKeys));
}
