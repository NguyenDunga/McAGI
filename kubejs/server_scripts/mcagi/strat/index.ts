/**
 * strat/index.ts � the STRATS registry surface (plans/M1/strat.plan.md).
 * brain imports this to enumerate candidates; nothing else indexes strats.
 * The array itself lives in catalog.ts (append-only, size-rule split).
 */
import { isStratEnabled } from "../config/config.js";
import type { MobState, Role } from "../state/state.js";
import type { StratDef } from "./_types.js";
import { compositionFits } from "./composition.js";
import { STRATS } from "./catalog.js";

export { STRATS } from "./catalog.js";

export function byKey(key: string): StratDef | null {
    return STRATS.find((s) => s.key === key) ?? null;
}

export function isEnabled(strat: StratDef): boolean {
    return isStratEnabled(strat.flags);
}

/**
 * Filter registry → candidates for this composition: kill switch on AND
 * every `required` role claimable from the members' assigned roles AND the
 * key's type/variant composition matched (composition.ts — M4).
 * Returns registry order (tie-break stable).
 */
export function candidates(members: MobState[]): StratDef[] {
    const have = new Map<Role, number>();
    for (const m of members) {
        if (m.role) have.set(m.role, (have.get(m.role) ?? 0) + 1);
    }
    return STRATS.filter((s) => {
        if (!isEnabled(s)) return false;
        if (!compositionFits(s.key, members)) return false;
        let shortfall = false;
        const need = new Map<Role, number>();
        for (const r of s.required) need.set(r, (need.get(r) ?? 0) + 1);
        need.forEach((n, role) => {
            if ((have.get(role) ?? 0) < n) shortfall = true;
        }); // no iterator protocol (Rhino)
        if (shortfall) return false;
        return true;
    });
}