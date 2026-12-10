/**
 * state.ts — ⭐ single source of truth (design/02). Bottom data layer.
 */
export type Uuid = string;

export type Vec3 = { x: number; y: number; z: number };

export type Role = "shield" | "range" | "demo" | "flank" | "utility";

export const TECH_KEYS = [
    "volley", "fling", "prime", "charge",
    "laneSlide", "dartIn", "dartOut", "peek",
    "wallClimb", "vault", "stairHop", "scramble",
    "coverAssist", "ride", "harass",
] as const;

export type TechKey = (typeof TECH_KEYS)[number];

export type SquadPhase = "scoring" | "executing" | "regroup";

export interface MobState {
    uid: number; // process-wide counter; phase = uid % 4
    type: string; // 'zombie' | 'skeleton' | 'creeper' | 'spider' | 'enderman'
    entity: unknown; // cached ServerEntity ref — opaque, never re-looked-up
    variant: string; // set at join, never mutated (e.g. "baby")
    pos: Vec3; // cached position snapshot — refreshed at rescan, not per-tick
    squadId: number; // -1 = unaffiliated
    role: Role | null;
    techCd: Map<TechKey, number>;
    busy: boolean;
    busySinceTick: number;
    lastSeenTarget: boolean;
    assignee: Uuid | null; // engagement pin — inert in M1 (19)
}

/** M4.5 cached-read shapes: same-layer sibling (size rule), re-exported so
 * consumers keep importing types from state.js. */
export type { ReachClass, ReachEstimate, StructureProbe } from "./reads.js";
import type { ReachEstimate, StructureProbe } from "./reads.js";

export interface TerrainBonus {
    lavaNear: number;
    ledgeNear: number;
    coverInLane: number;
    openSky: number;
    enclosed: number;
    crowd: number;
    structure: StructureProbe | null; // M4.5 — null until scanned (fail-open)
    reach: ReachEstimate | null; // M4.5 — null when unsolved (no claim)
}

export interface SquadState {
    id: number;
    leader: Uuid;
    members: Uuid[];
    target: Uuid | null; // the focus (19)
    phase: SquadPhase;
    stratKey: string | null;
    stepIndex: number;
    stepTick: number;
    rescoreCd: number;
    lastScore: number;
    terrain: TerrainBonus; // cached — never rescan in a step (law)
    group: Uuid[]; // engagement group — inert in M1 (19)
    assignments: Map<Uuid, Uuid>; // engagement map — inert in M1 (19)
}

export interface PlayerState {
    id: Uuid;
    pos: Vec3;
    prevPos: Vec3;
    velocity: Vec3;
    group: number; // -1 = unclustered — inert in M1 (19)
    heldItem: string | null;
    knockbackRes: number; // 0..1 — M2 burst aim through hit knockback (03 L2)
    lookDir: Vec3; // unit look vector — M4 enderman deterrence (07)
}

export interface TelemetryEntry {
    strat: string;
    score: number;
    outcome: string;
    durationTicks: number;
}
export const mobs = new Map<Uuid, MobState>();
export const squads = new Map<number, SquadState>();
export const players = new Map<Uuid, PlayerState>();
export const telemetryLog: TelemetryEntry[] = [];
let nextUid = 0, nextSquadId = 0;

/** Clear everything — the state a fresh server boot has. */
export function reset(): void {
    mobs.clear();
    squads.clear();
    players.clear();
    telemetryLog.length = 0;
    nextUid = 0;
    nextSquadId = 0;
}

export function allocUid(): number {
    return nextUid++;
}

export function allocSquadId(): number {
    return nextSquadId++;
}

export function phaseOf(uid: number): number {
    return uid % 4;
}

export function zeroTerrain(): TerrainBonus {
    return { lavaNear: 0, ledgeNear: 0, coverInLane: 0, openSky: 0, enclosed: 0, crowd: 0, structure: null, reach: null };
}

/** Shared cooldown contract (design/11): ready ⇔ cd ≤ 0. */
export function isTechReady(mob: MobState, key: TechKey): boolean {
    return (mob.techCd.get(key) ?? 0) <= 0;
}

/** Consume sets base × config.cooldownMult. Base declared by the tech's module. */
export function consumeTech(mob: MobState, key: TechKey, baseTicks: number, mult: number): void {
    mob.techCd.set(key, baseTicks * mult);
}

/** position delta → velocity for ballistic prediction; call once per tick. */
export function sampleVelocity(p: PlayerState): Vec3 {
    p.velocity = { x: p.pos.x - p.prevPos.x, y: p.pos.y - p.prevPos.y, z: p.pos.z - p.prevPos.z };
    p.prevPos = { ...p.pos };
    return p.velocity;
}
