/**
 * help.ts — `/mcagi help [topic]` (design/20 §5): the mod explained to a
 * stranger, in chat. Pages are curated prose (helpPagesCore/Ops), written
 * from GLOSSARY + design docs — never invented at runtime. {{placeholders}}
 * are injected from the pure config/strat registries at render time, so a
 * page can never describe a key the server no longer has.
 * Drift guard: devops/help.test.ts fails if a page drops a key/sub/topic.
 */
import type { CommandResult } from "../main/commands.js";
import { CONFIG_KEYS } from "../config/config.js";
import { STRATS } from "../strat/index.js";
import { CORE_PAGES } from "./helpPagesCore.js";
import { OPS_PAGES } from "./helpPagesOps.js";
import { SCENARIO_NAMES } from "./scenarios.js";

export const PAGES: Record<string, string[]> = Object.assign({}, CORE_PAGES, OPS_PAGES);

export const TOPICS = Object.keys(PAGES).sort();

function liveValue(key: string): string {
    if (key === "topics") return TOPICS.join(", ");
    if (key === "stratCount") return String(STRATS.length);
    if (key === "keyCount") return String(CONFIG_KEYS.length);
    if (key === "scenarios") return SCENARIO_NAMES.join(", ");
    return "";
}

function inject(line: string): string {
    return line.replace(/\{\{(\w+)\}\}/g, (_, k: string) => liveValue(k));
}

export function helpResult(topic: string): CommandResult {
    const name = topic === "" || topic === "help" ? "overview" : topic;
    const page = PAGES[name];
    if (page === undefined) {
        return {
            ok: false,
            lines: ['help: no page "' + topic + '" — topics: ' + TOPICS.join(", ")],
        };
    }
    return { ok: true, lines: page.map(inject) };
}
