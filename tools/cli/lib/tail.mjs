// tail.mjs — live log tail with filter presets + severity color (20 §6).
import { statSync, openSync, readSync, closeSync, existsSync } from "node:fs";

export const PRESETS = {
    mcagi: /\[mcagi\]/,
    errors: /Error in|op failed|UnsupportedOperation|Exception|Caused by|may not be sent/,
};
const C = { err: "\x1b[31m", info: "\x1b[36m", off: "\x1b[0m" };

export function colorize(line) {
    if (PRESETS.errors.test(line)) return C.err + line + C.off;
    if (line.includes("[mcagi]")) return C.info + line + C.off;
    return line;
}

/** Follow a log file (poll-based — robust across Windows rotations). */
export function tailFile(path, { presets = [], grep = null, fromStart = false, onLine } = {}) {
    const filters = presets.map((p) => PRESETS[p]).filter(Boolean);
    if (grep) filters.push(new RegExp(grep));
    let pos = existsSync(path) ? (fromStart ? 0 : statSync(path).size) : 0;
    const timer = setInterval(() => {
        try {
            const size = statSync(path).size;
            if (size < pos) pos = 0; // rotated/truncated — replay
            if (size === pos) return;
            const buf = Buffer.alloc(size - pos);
            const fh = openSync(path, "r");
            readSync(fh, buf, 0, buf.length, pos);
            closeSync(fh);
            pos = size;
            for (const line of buf.toString().split("\n")) {
                if (line === "") continue;
                if (filters.length > 0 && !filters.some((f) => f.test(line))) continue;
                onLine(colorize(line));
            }
        } catch {
            /* file not there yet */
        }
    }, 400);
    return { stop: () => clearInterval(timer) };
}