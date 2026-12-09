/**
 * brain/detect.ts — squad detection, ids, caps, invariant self-heal
 * (plans/M1/brain.plan.md). Pure: operates on state maps only, no entities.
 * No recruiting: composition only shrinks mid-fight.
 */
import {
    allocSquadId,
    mobs,
    players,
    squads,
    zeroTerrain,
    type MobState,
    type PlayerState,
    type SquadState,
    type Uuid,
    type Vec3,
} from "../state/state.js";
import type { Config } from "../config/config.js";

const NEW_SQUAD_RANGE = 24; // found a squad within 24 of a player (04)

function dist(a: Vec3, b: Vec3): number {
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/**
 * Repair before scanning (14): drop dead/left mobs, dissolve empty,
 * re-elect leader (lowest uid), fix double-affiliation (first squad id
 * wins), refresh pos snapshots. Unrepairable ⇒ dissolve.
 */
export function selfHeal(): void {
    const squadIds: number[] = []; squads.forEach((_squad, id) => squadIds.push(id)); // snapshot — no iterator protocol (Rhino)
    for (const id of squadIds) {
        const squad = squads.get(id);
        if (squad === undefined) continue;
        const alive: Uuid[] = [];
        for (const mid of squad.members) {
            const mob = mobs.get(mid);
            if (!mob) continue; // dead/left — drop
            if (mob.squadId !== -1 && mob.squadId !== squad.id) {
                if (mob.squadId < squad.id) continue; // first squad wins
                const other = squads.get(mob.squadId);
                if (other) other.members = other.members.filter((x) => x !== mid);
            }
            mob.squadId = squad.id;
            alive.push(mid);
        }
        squad.members = alive;
        if (alive.length === 0) {
            squads.delete(id);
            continue;
        }
        if (!alive.includes(squad.leader) || !mobs.has(squad.leader)) {
            squad.leader = lowestUid(alive);
        }
    }
}

/** Leader transfer: lowest-uid surviving member (exported for loop.ts). */
export function lowestUid(ids: Uuid[]): Uuid {
    let best: Uuid = ids[0] as Uuid;
    for (const id of ids) {
        if ((mobs.get(id)?.uid ?? Infinity) < (mobs.get(best)?.uid ?? Infinity)) best = id;
    }
    return best;
}

/** One detection pass (every rescanInterval): join → found → stay vanilla. */
export function rescan(_cfg: Config): void {
    selfHeal();
    const mobEntries: [Uuid, MobState][] = []; mobs.forEach((mob, id) => mobEntries.push([id, mob])); // no iterator protocol (Rhino)
    for (const [id, mob] of mobEntries) {
        if (mob.squadId !== -1) continue;
        if (!tryJoin(id, mob, _cfg)) tryFound(id, mob, _cfg);
    }
}

/** Join the nearest squad whose leader is within cohesionRadius, under cap. */
function tryJoin(id: Uuid, mob: MobState, cfg: Config): boolean {
    let best: SquadState | null = null; let bestD = Infinity;
    const squadList: SquadState[] = []; squads.forEach((squad) => squadList.push(squad)); // no iterator protocol (Rhino)
    for (const squad of squadList) {
        if (squad.members.length >= cfg.squadCap) continue;
        const leader = mobs.get(squad.leader);
        if (!leader) continue;
        const d = dist(mob.pos, leader.pos);
        if (d <= cfg.cohesionRadius && d < bestD) {
            best = squad;
            bestD = d;
        }
    }
    if (!best) return false;
    best.members.push(id);
    mob.squadId = best.id;
    return true;
}

/** Found a new squad if within 24 of a player; else stays vanilla. */
function tryFound(id: Uuid, mob: MobState, _cfg: Config): void {
    let nearest: Uuid | null = null; let bestD = NEW_SQUAD_RANGE;
    const playerList: PlayerState[] = []; players.forEach((p) => playerList.push(p)); // no iterator protocol (Rhino)
    for (const p of playerList) {
        const d = dist(mob.pos, p.pos);
        if (d <= bestD) {
            bestD = d;
            nearest = p.id;
        }
    }
    if (nearest === null) return;
    const squad: SquadState = {
        id: allocSquadId(),
        leader: id,
        members: [id],
        target: nearest,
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
    mob.squadId = squad.id;
    squads.set(squad.id, squad);
}
