/**
 * terrain/structure.test.ts — spec: structure.test.md (same folder, M4.5).
 * Pure over the counting fakeProbe; no game imports.
 */
import { describe, expect, it } from "vitest";
import { fakeProbe } from "../../../../tests/harness.js";
import type { Vec3 } from "../state/state.js";
import { DOOR_CAP, isSoftBlock, scanStructure } from "./structure.js";
import type { Budget } from "./terms.js";

const T: Vec3 = { x: 0, y: 0, z: 0 };
const SOLID = { solid: true, lava: false };
const AIR = { solid: false, lava: false };
const DIRT = { solid: true, lava: false, id: "minecraft:dirt" };
const STONE = { solid: true, lava: false, id: "minecraft:stone_bricks" };

function scan(map: Record<string, { solid: boolean; lava: boolean; id?: string }>, originY?: number) {
    const budget: Budget = { left: 40 };
    return { probe: scanStructure(fakeProbe(map), budget, T, originY), budget };
}

describe("face reads", () => {
    it("wallFaces counts solid cardinal faces; faceDirs names them", () => {
        expect(scan({ "1,0,0": SOLID }).probe.wallFaces).toBe(1);
        expect(scan({ "1,0,0": SOLID }).probe.faceDirs).toEqual([[1, 0]]);
        expect(scan({ "1,0,0": SOLID, "-1,0,0": SOLID, "0,0,1": SOLID, "0,0,-1": SOLID }).probe.wallFaces).toBe(4);
        expect(scan({}).probe.wallFaces).toBe(0);
    });

    it("a face is solid when the near OR mid cell is solid (d=1..2)", () => {
        expect(scan({ "2,0,0": SOLID }).probe.wallFaces).toBe(1); // mid-only
        expect(scan({ "3,0,0": SOLID }).probe.wallFaces).toBe(0); // beyond 3... d=3 not probed on the line
    });

    it("roofAbove reads solid within 4 above the head (y+3/y+4)", () => {
        expect(scan({ "0,3,0": SOLID }).probe.roofAbove).toBe(true);
        expect(scan({ "0,4,0": SOLID }).probe.roofAbove).toBe(true);
        expect(scan({}).probe.roofAbove).toBe(false);
    });

    it("doorCells: air gap under a lintel in a wall face (capped)", () => {
        const { probe } = scan({ "1,0,0": SOLID, "2,0,0": AIR, "2,1,0": SOLID });
        expect(probe.doorCells).toEqual([{ x: 2, y: 0, z: 0 }]);
        // no lintel ⇒ no door claim
        expect(scan({ "1,0,0": SOLID, "2,0,0": AIR }).probe.doorCells).toEqual([]);
        // cap law
        const all = {
            "1,0,0": SOLID, "2,0,0": AIR, "2,1,0": SOLID,
            "-1,0,0": SOLID, "-2,0,0": AIR, "-2,1,0": SOLID,
            "0,0,1": SOLID, "0,0,2": AIR, "0,1,2": SOLID,
            "0,0,-1": SOLID, "0,0,-2": AIR, "0,1,-2": SOLID,
        };
        expect(scan(all).probe.doorCells.length).toBeGreaterThan(0);
        expect(scan(all).probe.doorCells.length).toBeLessThanOrEqual(DOOR_CAP);
    });
});

describe("breachability + thickness", () => {
    it("breachable: soft ids only — stone and unknown are NOT soft (conservative)", () => {
        expect(scan({ "1,0,0": DIRT }).probe.breachable).toBe(true);
        expect(scan({ "1,0,0": STONE }).probe.breachable).toBe(false);
        expect(scan({ "1,0,0": SOLID }).probe.breachable).toBe(false); // no id ⇒ unknown ⇒ not soft
        expect(isSoftBlock("minecraft:dirt")).toBe(true);
        expect(isSoftBlock(undefined)).toBe(false);
    });

    it("thickWalls: near AND mid solid on the same face", () => {
        expect(scan({ "1,0,0": SOLID, "2,0,0": SOLID }).probe.thickWalls).toBe(true);
        expect(scan({ "1,0,0": SOLID }).probe.thickWalls).toBe(false);
    });
});

describe("kind classification", () => {
    const walls = { "1,0,0": SOLID, "-1,0,0": SOLID, "0,0,1": SOLID, "0,0,-1": SOLID };
    it("house = ≥3 faces + roof; natural = ≥3 faces, no roof", () => {
        expect(scan({ ...walls, "0,3,0": SOLID }).probe.kind).toBe("house");
        expect(scan(walls).probe.kind).toBe("natural");
    });

    it("pit: target ≥3 below the squad centroid (originY given)", () => {
        expect(scan({}, 5).probe.kind).toBe("pit");
        expect(scan({}, 2).probe.kind).toBe("open"); // drop < 3 ⇒ not pit
        expect(scan({}, undefined).probe.kind).toBe("open"); // no centroid ⇒ never pit
    });

    it("tower: pillar — ground under the feet, air beside, no walls/roof", () => {
        expect(scan({ "0,-1,0": SOLID, "1,-1,0": AIR }).probe.kind).toBe("tower");
        expect(scan({ "1,-1,0": SOLID }).probe.kind).toBe("open"); // flat ground beside ⇒ not a pillar
    });

    it("open: nothing read", () => {
        expect(scan({}).probe.kind).toBe("open");
    });
});

describe("budget + determinism (08 law)", () => {
    it("scanStructure spends ≤16 probes and never drives the budget negative", () => {
        const p = fakeProbe({}, SOLID); // maximal: every probe solid
        const budget: Budget = { left: 40 };
        scanStructure(p, budget, T, 5);
        expect(p.calls).toBeLessThanOrEqual(16);
        expect(budget.left).toBeGreaterThanOrEqual(0);
    });

    it("same map + same input ⇒ identical output", () => {
        const map = { "1,0,0": DIRT, "2,0,0": SOLID, "2,1,0": SOLID, "0,3,0": SOLID, "0,0,-1": SOLID };
        expect(scan(map).probe).toEqual(scan(map).probe);
    });
});