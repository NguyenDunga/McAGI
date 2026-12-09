/**
 * mobs/_types.ts — mob-layer contracts (design/11 canon; declared here per
 * 11 §Placement). No logic — types and doc comments only.
 */
import type { MobState, Role, SquadState, Vec3 } from "../state/state.js";
import type { StepDef } from "../strat/_types.js";

/** The ONLY surface strats touch a mob through (entity internals stay
 * behind primitives + the opaque cached ref on MobState.entity). */
export interface MobCtx {
    state: MobState;
    pos: Vec3; // snapshot for math
}

export interface MobBehavior {
    /** state-side mob type: 'zombie' | 'skeleton' | … */
    type: string;
    /** preference order when claiming slots ('any' = claim-preference only) */
    roles: (Role | "any")[];
    /** variant profile name (docs only — 'raider' etc.) */
    profile?: string;
    /** once when the squad commits & the role is assigned */
    onLock?(m: MobCtx): void;
    /** per brain-phase choreography */
    onStep?(m: MobCtx, step: StepDef): void;
    /** passive reactions — adaptation layer (M5); none declared in M2 */
    quirks?: Quirk[];
}

export interface Quirk {
    name: string;
    /** pure trigger check */
    active(m: MobCtx, squad: SquadState): boolean;
    /** bodies stay in the owning mob file */
    react(m: MobCtx, squad: SquadState): void;
}