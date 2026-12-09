/**
 * tests/harness.ts — shared fixtures (tests/harness.md, plans/M1/README.md).
 * NO game imports, ever. Deterministic by default; randomness is explicit.
 */
import {
    allocSquadId,
    allocUid,
    mobs,
    players,
    reset,
    squads,
    zeroTerrain,
    type MobState,
    type PlayerState,
    type Role,
    type SquadState,
    type TechKey,
    type Uuid,
    type Vec3,
} from "../kubejs/server_scripts/mcagi/state/state.js";
import type { StepCtx, StepDef } from "../kubejs/server_scripts/mcagi/strat/_types.js";
import { NULL_OPS, type EntityOps } from "../kubejs/server_scripts/mcagi/primitives/_types.js";
import type { BlockSample, TerrainProbe } from "../kubejs/server_scripts/mcagi/terrain/_types.js";
import type { Hazard, MoveProbe } from "../kubejs/server_scripts/mcagi/movement/_types.js";
import { MOB_GRAVITY } from "../kubejs/server_scripts/mcagi/movement/core.js";
import { tickOneSquad } from "../kubejs/server_scripts/mcagi/brain/index.js";
import { current as cfg, resetConfig } from "../kubejs/server_scripts/mcagi/config/config.js";

export interface HarnessMob extends MobState {
    id: Uuid;
}

export interface PhaseSpy {
    phase: number;
}

export interface MobOpts {
    pos?: Vec3;
    role?: Role | null;
    squadId?: number;
    variant?: string;
}

const PREFERENCE: Record<string, Role> = {
    zombie: "shield",
    baby_zombie: "flank",
    skeleton: "range",
    creeper: "demo",
    spider: "flank",
    enderman: "utility",
};

export function resetAll(): void {
    reset();
    resetConfig();
}

export function makeMob(type: string, opts: MobOpts = {}): HarnessMob {
    const uid = allocUid();
    const id: Uuid = `mob-${uid}`;
    const mob: HarnessMob = {
        uid,
        id,
        type,
        entity: null,
        variant: opts.variant ?? "adult",
        pos: opts.pos ?? { x: 0, y: 0, z: 0 },
        squadId: opts.squadId ?? -1,
        role: opts.role !== undefined ? opts.role : (PREFERENCE[type] ?? null),
        techCd: new Map<TechKey, number>(),
        busy: false,
        busySinceTick: 0,
        lastSeenTarget: true,
        assignee: null,
    };
    mobs.set(id, mob);
    return mob;
}

export function makePlayer(id: Uuid = "player-1", pos: Vec3 = { x: 0, y: 0, z: 0 }): PlayerState {
    const p: PlayerState = {
        id,
        pos: { ...pos },
        prevPos: { ...pos },
        velocity: { x: 0, y: 0, z: 0 },
        group: -1,
        heldItem: null,
        knockbackRes: 0,
        lookDir: { x: 0, y: 0, z: 1 },
    };
    players.set(id, p);
    return p;
}

/** Squad fixture: leader = lowest uid, roles bound by type preference. */
export function makeSquad(mobList: HarnessMob[], targetId: Uuid | null = "player-1"): SquadState {
    const sorted = [...mobList].sort((a, b) => a.uid - b.uid);
    const leader = sorted[0] as HarnessMob;
    const squad: SquadState = {
        id: allocSquadId(),
        leader: leader.id,
        members: sorted.map((m) => m.id),
        target: targetId,
        phase: "scoring",
        stratKey: null,
        stepIndex: 0,
        stepTick: 0,
        rescoreCd: 0,
        lastScore: 0,
        terrain: zeroTerrain(),
        group: [],
        assignments: new Map(),
    };
    for (const m of sorted) {
        m.squadId = squad.id;
        if (m.role === null) m.role = PREFERENCE[m.type] ?? null;
    }
    squads.set(squad.id, squad);
    return squad;
}

export function stepClock(start = 0): { tick(): number; advance(n: number): void } {
    let t = start;
    return { tick: () => t, advance: (n: number) => (t += n) };
}

export function mulberry32(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Drive one squad's brain loop for n phases (leader-phase agnostic). */
export function runPhases(
    squad: SquadState,
    n: number,
    clock = stepClock(),
    useCfg = cfg,
    ops?: EntityOps,
    ports?: { build?: StepCtx["build"]; interop?: StepCtx["interop"] },
): void {
    for (let i = 0; i < n; i++) {
        clock.advance(1);
        tickOneSquad(squad.id, clock.tick(), useCfg, ops, ports);
    }
}

export interface OpsSpyCalls {
    setTarget: Array<{ mobUid: number; target: Uuid | null }>;
    shootArrow: Array<{ mobUid: number; from: Vec3; v: Vec3 }>;
    lookAt: Array<{ mobUid: number; yaw: number; pitch: number }>;
    setMotion: Array<{ mobUid: number; v: Vec3 }>;
    jump: Array<{ mobUid: number; power: number }>;
    prime: Array<{ mobUid: number; fuseTicks: number }>;
    defuse: Array<{ mobUid: number }>;
    charge: Array<{ mobUid: number; on: boolean }>;
    place: Array<{ mobUid: number; cell: Vec3; block: string }>;
    clear: Array<{ mobUid: number; cell: Vec3 }>;
    ride: Array<{ mobUid: number; mountUid: number }>;
    /** interleaved call order across all ops — ordering locks (e.g.
     * prime-after-anchor, VERIFY #3) assert against this. */
    order: string[];
}

/** Recording EntityOps — strat/mob tests assert ops calls, never the game. */
export function spyOps(): EntityOps & { calls: OpsSpyCalls } {
    const calls: OpsSpyCalls = {
        setTarget: [],
        shootArrow: [],
        lookAt: [],
        setMotion: [],
        jump: [],
        prime: [],
        defuse: [],
        charge: [],
        place: [],
        clear: [],
        ride: [],
        order: [],
    };
    return {
        calls,
        setTarget: (mobUid, target) => {
            calls.order.push("setTarget");
            calls.setTarget.push({ mobUid, target });
        },
        shootArrow: (mobUid, from, v) => {
            calls.order.push("shootArrow");
            calls.shootArrow.push({ mobUid, from, v });
        },
        lookAt: (mobUid, yaw, pitch) => {
            calls.order.push("lookAt");
            calls.lookAt.push({ mobUid, yaw, pitch });
        },
        setMotion: (mobUid, v) => {
            calls.order.push("setMotion");
            calls.setMotion.push({ mobUid, v });
        },
        jump: (mobUid, power) => {
            calls.order.push("jump");
            calls.jump.push({ mobUid, power });
        },
        prime: (mobUid, fuseTicks) => {
            calls.order.push("prime");
            calls.prime.push({ mobUid, fuseTicks });
        },
        defuse: (mobUid) => {
            calls.order.push("defuse");
            calls.defuse.push({ mobUid });
        },
        charge: (mobUid, on) => {
            calls.order.push("charge");
            calls.charge.push({ mobUid, on });
        },
        place: (mobUid, cell, block) => {
            calls.order.push("place");
            calls.place.push({ mobUid, cell, block });
        },
        clear: (mobUid, cell) => {
            calls.order.push("clear");
            calls.clear.push({ mobUid, cell });
        },
        ride: (mobUid, mountUid) => {
            calls.order.push("ride");
            calls.ride.push({ mobUid, mountUid });
        },
    };
}

export interface FakeProbe extends TerrainProbe {
    /** blockAt call count — the terrain budget assertion (design/08). */
    calls: number;
}

/** Counting TerrainProbe over a sparse map — keys "x,y,z" (integers).
 * `fallback` answers every unmapped cell (budget-maximal maps). */
export function fakeProbe(map: Record<string, BlockSample> = {}, fallback: BlockSample | null = null): FakeProbe {
    const probe: FakeProbe = {
        calls: 0,
        blockAt: (x, y, z) => {
            probe.calls++;
            return map[`${x},${y},${z}`] ?? fallback;
        },
    };
    return probe;
}

export interface StepSpies {
    enter: number;
    exit: number;
    run: number;
    broken: number;
}

/** Spy step for lifecycle assertions (exactly-once, order, throws). */
export function spyStep(
    name: string,
    opts: {
        runResult?: boolean;
        brokenResult?: boolean;
        timeoutMult?: number;
        onRun?: (calls: number) => boolean;
        throwOnRun?: boolean;
        throwOnBroken?: boolean;
        spies?: StepSpies;
        required?: Role[];
    } = {},
): StepDef {
    const spies = opts.spies ?? { enter: 0, exit: 0, run: 0, broken: 0 };
    let runCalls = 0;
    return {
        name,
        required: opts.required ?? ["shield"],
        timeoutMult: opts.timeoutMult,
        onEnter: () => spies.enter++,
        run: () => {
            spies.run++;
            runCalls++;
            if (opts.throwOnRun) throw new Error(`${name}: injected run() throw`);
            if (opts.onRun) return opts.onRun(runCalls);
            return opts.runResult ?? false;
        },
        isBroken: () => {
            spies.broken++;
            if (opts.throwOnBroken) throw new Error(`${name}: injected isBroken() throw`);
            return opts.brokenResult ?? false;
        },
        onExit: () => spies.exit++,
    };
}

export function makeCtx(squad: SquadState, tick = 0, ops: EntityOps = NULL_OPS): StepCtx {
    return {
        squad,
        stepIndex: squad.stepIndex,
        tick,
        member: () => null,
        members: () => [],
        target: players.get(squad.target ?? "") as PlayerState,
        terrain: squad.terrain,
        group: () => [players.get(squad.target ?? "") as PlayerState],
        assigneeFor: () => players.get(squad.target ?? "") as PlayerState,
        ops,
    };
}

// ── M4: mock world for the movement suite (movement.test.md) ──

export interface MockWorld {
    /** counting MoveProbe over the grid (budget assertions) */
    probe: MoveProbe;
    calls: { n: number };
    solid(cells: Array<[number, number, number]>): void;
    setHazard(x: number, y: number, z: number, hazard: Hazard): void;
    isSolid(x: number, y: number, z: number): boolean;
    /** one tick of mob physics: v.y -= g; p += v (horizontal drag per cell) */
    step(p: Vec3, v: Vec3): Vec3;
    /** seeded teammate-push noise (ghosting suite input) */
    noise(rng: () => number, scale: number): Vec3;
}

export function mockWorld(): MockWorld {
    const solids = new Set<string>();
    const hazards = new Map<string, Hazard>();
    const calls = { n: 0 };
    const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
    const probe: MoveProbe = {
        blockAt(x, y, z) {
            calls.n++;
            const k = key(x, y, z);
            return { solid: solids.has(k), hazard: hazards.get(k) ?? "none" };
        },
    };
    return {
        probe,
        calls,
        solid: (cells) => {
            for (const [x, y, z] of cells) solids.add(key(x, y, z));
        },
        setHazard: (x, y, z, hazard) => hazards.set(key(x, y, z), hazard),
        isSolid: (x, y, z) => solids.has(key(x, y, z)),
        step(p, v) {
            return { x: p.x + v.x, y: p.y + v.y - MOB_GRAVITY, z: p.z + v.z };
        },
        noise: (rng, scale) => ({ x: (rng() * 2 - 1) * scale, y: 0, z: (rng() * 2 - 1) * scale }),
    };
}
