/**
 * capture.ts — in-memory capture bus for the operator console (design/20).
 * Every `/mcagi` reply line passes through recordReply; every fail-open
 * error passes through recordError. `/mcagi verify` checks evaluate against
 * these buffers — the checks see exactly what the operator would see.
 * Pure: no game imports, no KubeJS. Ring-capped so a long session can't
 * grow the heap without bound.
 */

const MAX_LINES = 1500;

const replies: string[] = [];
const errors: string[] = [];

function push(buf: string[], line: string): void {
    buf.push(line);
    if (buf.length > MAX_LINES) buf.splice(0, buf.length - MAX_LINES);
}

export function recordReply(lines: string[]): void {
    for (let i = 0; i < lines.length; i++) push(replies, lines[i] as string);
}

export function recordError(line: string): void {
    push(errors, line);
}

/** Wipe both buffers — called at the start of every run/verify walk. */
export function clearCapture(): void {
    replies.length = 0;
    errors.length = 0;
}

/** Read surface for checks + `/mcagi errors` — snapshots, never live views. */
export interface CaptureView {
    replies(): string[];
    errors(): string[];
    has(re: RegExp): boolean;
    matching(re: RegExp): string[];
    errorCount(): number;
}

export function captureView(): CaptureView {
    return {
        replies: () => replies.slice(),
        errors: () => errors.slice(),
        has: (re) => replies.some((l) => re.test(l)),
        matching: (re) => replies.filter((l) => re.test(l)),
        errorCount: () => errors.length,
    };
}
