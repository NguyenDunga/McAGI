/**
 * brain/roles.ts — role binding by preference (plans/M1/brain.plan.md).
 * zombie→shield · baby zombie→flank · skeleton→range · creeper→demo ·
 * spider→flank · enderman→utility; ties nearest-first (uid order);
 * unpreferred ('any') mobs claim last. Pure.
 */
import type { MobState, Role } from "../state/state.js";

const PREFERENCE: Record<string, Role> = {
    zombie: "shield",
    skeleton: "range",
    creeper: "demo",
    spider: "flank",
    enderman: "utility",
};

/** Preferred role for a mob; baby zombies claim flank (profile 'raider'). */
export function preferredRole(mob: Pick<MobState, "type" | "variant">): Role | null {
    if (mob.type === "zombie" && mob.variant === "baby") return "flank";
    return PREFERENCE[mob.type] ?? null;
}

/** Can this mob fill the role (by preference, not current assignment)? */
export function canClaim(mob: MobState, role: Role): boolean {
    const pref = preferredRole(mob);
    return pref === null || pref === role;
}

/**
 * Bind mobs to the strat's ordered role list (mutates mob.role).
 * Returns false if a required slot cannot be filled (not a candidate).
 * Preference-holders fill their role first; 'any' mobs claim last;
 * ties broken by uid (deterministic stand-in for nearest-first).
 */
export function bindRoles(memberMobs: MobState[], required: Role[]): boolean {
    const byUid = memberMobs.slice().sort((a, b) => a.uid - b.uid);
    const taken = new Set<MobState>();
    for (const role of required) {
        const pool = byUid.filter((m) => !taken.has(m) && canClaim(m, role));
        if (pool.length === 0) return false;
        pool.sort((a, b) => rank(a, role) - rank(b, role) || a.uid - b.uid);
        const pick = pool[0] as MobState;
        taken.add(pick);
        pick.role = role;
    }
    for (const m of byUid) {
        if (!taken.has(m)) m.role = preferredRole(m) ?? m.role;
    }
    return true;
}

function rank(mob: MobState, role: Role): number {
    return preferredRole(mob) === role ? 0 : 1;
}
