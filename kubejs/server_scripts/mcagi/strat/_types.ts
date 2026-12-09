/**
 * strat/_types.ts — strat-layer contracts (design/11, plans/M1/strat.plan.md).
 * No logic — only the contracts every strat file implements against.
 */
import type { MobState, PlayerState, Role, SquadState, TerrainBonus, Vec3 } from "../state/state.js";
import type { EntityOps } from "../primitives/_types.js";

export interface StepCtx {
    squad: SquadState;
    stepIndex: number;
    tick: number;
    /** bound actor for this step's slot, or null (missing optional → skip). */
    member(role: Role): MobState | null;
    /** all actors claiming a role (e.g. 2 skeletons). */
    members(role: Role): MobState[];
    /** the squad focus target with velocity + tags. */
    target: PlayerState;
    /** cached TerrainBonus — never rescan terrain in a step (law). */
    terrain: TerrainBonus;
    /** M1: inert (19) — returns [target]. */
    group(): PlayerState[];
    /** M1: inert (19) — always returns the focus target. */
    assigneeFor(mob: MobState): PlayerState;
    /** M2: the execution seam — plans reach the world ONLY through this
     * (main.ts implements; NULL_OPS headless). design/03 + plans/M2. */
    ops: EntityOps;
    /** M4: enderman build inputs (07) — whitelist (runtime tag read) +
     * nearby-block map. Absent ⇒ build strats fail open (regroup). */
    build?: {
        whitelist: ReadonlySet<string>;
        nearby(center: Vec3, radius: number): Map<string, string>;
    };
    /** M4: interop availability (18 §1) — surgery primary/fallback proof;
     * ride = jockey verified (VERIFY #7). Absent ⇒ degrade, never crash. */
    interop?: { goalSurgery: boolean; ride: boolean };
}

export interface StepDef {
    /** unique within the strat (telemetry/debug). */
    name: string;
    /** roles this step acts on (⊆ strat.required). */
    required: Role[];
    /** default 1 → timeout = 60 × cooldownMult × mult. */
    timeoutMult?: number;
    /** once, before first run (policies, L1 locks). */
    onEnter?(ctx: StepCtx): void;
    /** per brain phase; true = completion met. */
    run(ctx: StepCtx): boolean;
    /** checked BEFORE run each phase; true → break → regroup. */
    isBroken(ctx: StepCtx): boolean;
    /** once on advance/break/dissolve (policy restore, busy release). */
    onExit?(ctx: StepCtx): void;
}

export interface StratDef {
    /** registry + kill-switch key (composition key, 11). */
    key: string;
    /** ordered; a missing required member → not a candidate. */
    required: Role[];
    /** scoring input (M5 telemetry decays the effective weight). */
    baseWeight: number;
    steps: StepDef[];
    /** per-strat kill switch, keyed against config.strats. */
    flags: string;
}
