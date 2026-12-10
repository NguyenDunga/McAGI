/**
 * terrain/terrain.test.ts — spec: terrain.test.md (same folder, M3 WP2).
 * Budget law + fail-open + per-term math over the counting fakeProbe.
 * Pure, deterministic; no game imports.
 */
import { describe, expect, it } from "vitest";
import { fakeProbe } from "../../../../tests/harness.js";
import type { Vec3 } from "../state/state.js";
import { SCAN_BUDGET, safeScan, scanTerrain } from "./scan.js";
import { countCrowd, scanColumn, scanLane, scanRing, type Budget } from "./terms.js";

const T: Vec3 = { x: 0, y: 0, z: 0 };
const SOLID = { solid: true, lava: false };
const AIR = { solid: false, lava: false };
const LAVA = { solid: false, lava: true };

describe("budget (the 08 law)", () => {
    it("scanTerrain never exceeds SCAN_BUDGET probes for any input", () => {
        for (const probe of [
            fakeProbe({}), // all-null world
            fakeProbe({}, SOLID), // maximal: solid everywhere
            fakeProbe({}, AIR), // open world
            fakeProbe({}, LAVA), // hazard everywhere
        ]) {
            const bonus = scanTerrain(probe, { target: T, ranged: [{ x: 6, y: 0, z: 0 }], players: [] });
            expect(probe.calls).toBeLessThanOrEqual(SCAN_BUDGET);
            expect(bonus).toBeDefined();
        }
    });

    it("budget exhaustion degrades, never throws (unfilled terms stay 0)", () => {
        // fallback solid ⇒ ring spends its full 24, column finds a ceiling at h=1
        const probe = fakeProbe({}, SOLID);
        const bonus = scanTerrain(probe, { target: T, ranged: [], players: [] });
        expect(probe.calls).toBeLessThanOrEqual(SCAN_BUDGET);
        expect(bonus.enclosed).toBe(1);
    });
});

describe("probe-failure posture (14 fail-open)", () => {
    it("null everywhere ⇒ probed terms 0, crowd still counts, no throw", () => {
        const probe = fakeProbe({});
        const bonus = scanTerrain(probe, { target: T, ranged: [{ x: 6, y: 0, z: 0 }], players: [{ x: 1, y: 0, z: 0 }] });
        expect(bonus.lavaNear).toBe(0);
        expect(bonus.ledgeNear).toBe(0);
        expect(bonus.coverInLane).toBe(0);
        expect(bonus.openSky).toBe(0); // nothing sampled ⇒ no claim either way
        expect(bonus.enclosed).toBe(0);
        expect(bonus.crowd).toBe(1);
    });

    it("safeScan wraps a throwing probe into zeroTerrain", () => {
        const bonus = safeScan(
            {
                blockAt: () => {
                    throw new Error("interop fault");
                },
            },
            { target: T, ranged: [], players: [] },
        );
        expect(bonus).toEqual({ lavaNear: 0, ledgeNear: 0, coverInLane: 0, openSky: 0, enclosed: 0, crowd: 0, structure: null, reach: null });
    });
});

describe("per-term math (hand-built small maps)", () => {
    it("lavaNear counts lava in the ring; distance and solids don't", () => {
        // ring columns: dirs × radii {4,6} at ground level y−1
        expect(scanRing(fakeProbe({ "6,-1,0": LAVA }), { left: 40 }, T).lavaNear).toBe(1);
        expect(scanRing(fakeProbe({ "7,-1,0": LAVA }), { left: 40 }, T).lavaNear).toBe(0); // outside 6
        expect(scanRing(fakeProbe({ "6,-1,0": SOLID }), { left: 40 }, T).lavaNear).toBe(0);
    });

    it("ledgeNear counts solid ground with air 3 below", () => {
        const map = { "4,-1,0": SOLID, "4,-4,0": AIR };
        expect(scanRing(fakeProbe(map), { left: 40 }, T).ledgeNear).toBe(1);
        // solid all the way down ⇒ no ledge
        expect(scanRing(fakeProbe({ "4,-1,0": SOLID, "4,-4,0": SOLID }), { left: 40 }, T).ledgeNear).toBe(0);
    });

    it("coverInLane counts solids strictly between target and member", () => {
        const ranged = [{ x: 6, y: 0, z: 0 }];
        expect(scanLane(fakeProbe({ "3,0,0": SOLID }), { left: 40 }, T, ranged)).toBe(1);
        expect(scanLane(fakeProbe({}), { left: 40 }, T, ranged)).toBe(0); // empty lane
        expect(scanLane(fakeProbe({}), { left: 40 }, T, [])).toBe(0); // no members
    });

    it("openSky / enclosed read the ceiling column", () => {
        const air = fakeProbe({ "0,1,0": AIR, "0,2,0": AIR, "0,3,0": AIR, "0,4,0": AIR, "0,5,0": AIR, "0,6,0": AIR, "0,7,0": AIR, "0,8,0": AIR });
        expect(scanColumn(air, { left: 40 }, T)).toEqual({ openSky: 1, enclosed: 0 });
        const ceiling = fakeProbe({ "0,4,0": SOLID });
        expect(scanColumn(ceiling, { left: 40 }, T)).toEqual({ openSky: 0, enclosed: 1 });
        const highRoof = fakeProbe({ "0,8,0": SOLID });
        expect(scanColumn(highRoof, { left: 40 }, T)).toEqual({ openSky: 0, enclosed: 0 });
    });

    it("crowd counts players within 8 without probing", () => {
        const probe = fakeProbe({});
        const n = countCrowd(T, [{ x: 2, y: 0, z: 0 }, { x: 20, y: 0, z: 0 }, { x: 0, y: 0, z: 8 }]);
        expect(n).toBe(2);
        expect(probe.calls).toBe(0);
    });
});

describe("shape + determinism", () => {
    it("result is a full TerrainBonus (six numeric keys ≥ 0, M4.5 reads nullable)", () => {
        const bonus = scanTerrain(fakeProbe({ "6,-1,0": LAVA }), { target: T, ranged: [], players: [{ x: 0, y: 0, z: 1 }] });
        expect(Object.keys(bonus).sort()).toEqual(["coverInLane", "crowd", "enclosed", "lavaNear", "ledgeNear", "openSky", "reach", "structure"]);
        for (const k of ["lavaNear", "ledgeNear", "coverInLane", "openSky", "enclosed", "crowd"] as const) {
            expect(bonus[k]).toBeGreaterThanOrEqual(0);
        }
    });

    it("same map + same input ⇒ identical output", () => {
        const map = { "6,-1,0": LAVA, "4,-1,0": SOLID, "4,-4,0": AIR, "0,4,0": SOLID, "3,0,0": SOLID };
        const input = { target: T, ranged: [{ x: 6, y: 0, z: 0 }], players: [{ x: 1, y: 0, z: 0 }] };
        expect(scanTerrain(fakeProbe(map), input)).toEqual(scanTerrain(fakeProbe(map), input));
    });

    it("budget object is shared and never negative", () => {
        const budget: Budget = { left: 3 };
        scanRing(fakeProbe({}, SOLID), budget, T);
        expect(budget.left).toBeGreaterThanOrEqual(0);
    });
});