/**
 * primitives/burst.ts — L2 burst schedule assembly (design/03, burst).
 * One arrow per release, arrivals one PLAYER_IFRAME_GAP apart (each lands
 * as the previous damage registers), beat 2 aimed through beat 1's expected
 * knockback. Beats that can't meet the spacing are dropped, never fired
 * into i-frames. Pure.
 */
import type { Vec3 } from "../state/state.js";
import type { ArrowConsts, BurstShot, KnockbackCtx, Shot } from "./_types.js";
import { ARROW_CONSTS, ARROW_MAX_SPEED, PLAYER_IFRAME_GAP, TOL, apexOf, len, solveAtTime, solveBallistics } from "./arrow.js";
import { knockbackShift } from "./volley.js";

/** Apex clearance a "high" beat must gain over the low beat (03). */
export const APEX_GAP = 3;

/** A burst may not stretch past this many ticks (one cooldown window). */
export const MAX_BURST_TICKS = 40;

/** Smallest-T arc above `low` with apex ≥ low apex + APEX_GAP, within TOL
 * and speed. null when no apex-clearing arc exists (degrade: low only). */
export function loftedAbove(from: Vec3, to: Vec3, low: Shot, c: ArrowConsts): Shot | null {
    const lowApex = apexOf(from, low.v, c, low.ticks);
    for (let t = low.ticks + 2; t <= 160; t += 2) {
        const shot = solveAtTime(from, to, t, c);
        if (shot.miss > TOL || len(shot.v) > ARROW_MAX_SPEED) continue;
        if (apexOf(from, shot.v, c, t) >= lowApex + APEX_GAP) return shot;
    }
    return null;
}

/**
 * Build the burst schedule. Beat 1 = flattenest to `to`; beat 2 = lofted,
 * aimed through beat 1's knockback (2-pass: solve → shift → re-solve),
 * released so arrivals sit one i-frame gap after beat 1 (release yields to
 * the gap — flight times are physics). No beat ⇒ null (never fires blind).
 */
export function burstPlan(
    from: Vec3,
    to: Vec3,
    kb: KnockbackCtx,
    opts: { count?: 2 | 3; spread?: number; c?: ArrowConsts; dodgeAim?: Vec3 } = {},
): BurstShot[] | null {
    const c = opts.c ?? ARROW_CONSTS;
    const spread = opts.spread ?? 4;
    const low = solveBallistics(from, to, c);
    if (!low) return null;
    const shots: BurstShot[] = [beat("low", 0, low)];
    if ((opts.count ?? 2) >= 2) addHighBeat(shots, from, to, low, kb, spread, c);
    if ((opts.count ?? 2) >= 3 && opts.dodgeAim) addDodgeBeat(shots, from, opts.dodgeAim, low, spread, c);
    return shots;
}

function beat(arc: BurstShot["arc"], fireAt: number, shot: Shot): BurstShot {
    return { arc, fireAt, arriveAt: fireAt + shot.ticks, v: shot.v, ticks: shot.ticks, miss: shot.miss };
}

/** Beat 2: lofted + knockback-aimed; release pushed so arriveAt lands one
 * i-frame gap after beat 1. Dropped when the gap can't be met in budget. */
function addHighBeat(
    shots: BurstShot[],
    from: Vec3,
    to: Vec3,
    low: Shot,
    kb: KnockbackCtx,
    spread: number,
    c: ArrowConsts,
): void {
    let aim = to;
    let high: Shot | null = null;
    for (let pass = 0; pass < 2; pass++) {
        high = loftedAbove(from, aim, low, c);
        if (!high) return;
        const shift = knockbackShift(low.v, kb, high.ticks);
        const next: Vec3 = { x: to.x + shift.x, y: to.y + shift.y, z: to.z + shift.z };
        if (len({ x: next.x - aim.x, y: next.y - aim.y, z: next.z - aim.z }) < 0.05) break;
        aim = next;
    }
    if (!high) return;
    const fireAt = Math.max(spread, low.ticks + PLAYER_IFRAME_GAP - high.ticks);
    if (fireAt > MAX_BURST_TICKS) return; // drop — never fire into i-frames
    shots.push(beat("high", fireAt, high));
}

/** Beat 3 (triple): post-dodge aim. M2 never schedules it (gate is false);
 * the machinery is landed + tested so M5 only feeds the window. */
function addDodgeBeat(
    shots: BurstShot[],
    from: Vec3,
    dodgeAim: Vec3,
    low: Shot,
    spread: number,
    c: ArrowConsts,
): void {
    const shot = solveAtTime(from, dodgeAim, Math.max(low.ticks, 6), c);
    if (shot.miss > TOL) return;
    const fireAt = Math.max(spread * 2, shots[shots.length - 1]!.arriveAt + PLAYER_IFRAME_GAP - shot.ticks);
    if (fireAt > MAX_BURST_TICKS) return;
    shots.push(beat("post-dodge", fireAt, shot));
}