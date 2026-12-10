/**
 * probe.ts — the live TerrainProbe (M3 gate: terrain scan ≤ budget).
 * Spot reads through the KubeJS level wrapper (canary-proven: getBlock →
 * String(bs) = registry id). Never force-loads, never throws (14): a
 * missing level or a fault degrades to null ⇒ safeScan → zeroTerrain.
 */
import type { BlockSample, TerrainProbe } from "../terrain/_types.js";
import type { LevelHandle } from "./ops.js";

const AIRY = ["minecraft:air", "minecraft:cave_air", "minecraft:void_air"];
const FLUIDS = ["minecraft:water", "minecraft:flowing_water", "minecraft:lava", "minecraft:flowing_lava"];

function sampleOf(bs: unknown): BlockSample | null {
    if (bs == null) return null;
    const id = String(bs); // LevelBlock stringifies to the registry id
    let solid = true;
    for (const airy of AIRY) if (id === airy) solid = false;
    for (const fl of FLUIDS) if (id === fl) solid = false;
    return { solid, lava: id.indexOf("lava") >= 0, id };
}

export function makeProbe(levelOf: () => LevelHandle | null): TerrainProbe {
    return {
        blockAt(x: number, y: number, z: number): BlockSample | null {
            try {
                const lvl = levelOf();
                if (lvl === null) return null;
                return sampleOf(lvl.getBlock(x, y, z));
            } catch {
                return null;
            }
        },
    };
}