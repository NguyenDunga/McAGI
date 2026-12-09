/**
 * strat/composition.ts — the type/variant gate (M4).
 * Roles alone are not enough once flank/utility collide (spider vs baby
 * zombie): a strat keyed by composition only fits a squad whose members
 * actually match the key's type multiset. Pure; used by candidates().
 */
import type { MobState } from "../state/state.js";

/** The five overworld hostile types the composition keys may name. */
const TYPES = ["zombie", "skeleton", "creeper", "spider", "enderman"] as const;

export interface TypeNeed {
    type: string;
    baby: boolean;
}

/**
 * Parse a composition key into type needs. `dummy` and `full_squad` are
 * role-gated, not composition-gated ⇒ null. Unknown segments ⇒ null
 * (fail open: the strat stays available, roles still gate it).
 */
export function compositionOf(key: string): TypeNeed[] | null {
    if (key === "dummy" || key === "full_squad") return null;
    const parts = key.split("_");
    const need: TypeNeed[] = [];
    for (let i = 0; i < parts.length; i++) {
        if (parts[i] === "baby" && parts[i + 1] === "zombie") {
            need.push({ type: "zombie", baby: true });
            i++;
        } else if ((TYPES as readonly string[]).includes(parts[i]!)) {
            need.push({ type: parts[i]!, baby: false });
        } else {
            return null;
        }
    }
    return need;
}

/** Adult strats reject baby members and vice versa — variant is part of
 * the composition, not a cosmetic. */
function matches(m: MobState, need: TypeNeed): boolean {
    return m.type === need.type && (m.variant === "baby") === need.baby;
}

/** True when every need in the key can be matched by a distinct member. */
export function compositionFits(key: string, members: MobState[]): boolean {
    const need = compositionOf(key);
    if (need === null) return true; // role-gated keys
    const pool = members.slice();
    for (const n of need) {
        const idx = pool.findIndex((m) => matches(m, n));
        if (idx === -1) return false;
        pool.splice(idx, 1);
    }
    return true;
}