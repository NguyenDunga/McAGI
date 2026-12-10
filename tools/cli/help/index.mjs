// help/index.mjs — static explainer pages with live-value injection (20 §5).
// Prose lives in pages/*.md (GLOSSARY-grounded, never invented at runtime);
// {{placeholders}} are filled from the live/fallback schema at render time.
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "pages");

export const TOPICS = readdirSync(DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.slice(0, -3))
    .sort();

export function render(topic, live = {}) {
    const name = topic === "" || topic === "help" ? "overview" : topic;
    let text;
    try {
        text = readFileSync(join(DIR, name + ".md"), "utf8");
    } catch {
        return `no help page "${topic}" — topics: ${TOPICS.join(", ")}`;
    }
    return text.replace(/\{\{(\w+)\}\}/g, (_, k) => (live[k] !== undefined ? String(live[k]) : ""));
}

/** Live values injected into every page; schema-shaped, server-truthful. */
export function liveVars(schema) {
    return {
        stratCount: String(schema.strats.length),
        keyCount: String(schema.keys.length),
        tiers: schema.tiers.join(" "),
        topics: TOPICS.join(", "),
    };
}