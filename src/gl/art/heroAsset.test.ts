import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { releaseHeroMeshes } from "./heroAsset";

const MODELS = path.resolve(import.meta.dirname, "../../../public/models");
/** Routes whose hero uses Blender-built assets, with the size in metres each file must fit in. */
const ROUTES: Record<string, Record<string, number>> = {
  board: { "crown.glb": 3, "hall.glb": 6, "sanctum.glb": 4 },
  events: { "coin.glb": 2.1 },
  guide: { "window.glb": 2 },
  home: { "letter.glb": 1.1 },
  join: { "gate.glb": 7.5 },
  suggestions: { "desk.glb": 14 },
  about: { "gateway.glb": 18.5, "medallion.glb": 12.5 },
};

interface GltfJson {
  extensionsUsed?: string[];
  images?: { mimeType: string }[];
  accessors: { count: number; min?: number[]; max?: number[] }[];
  meshes: { primitives: { indices: number; attributes: Record<string, number> }[] }[];
  nodes: { scale?: number[] }[];
}

function readGlb(file: string) {
  const buffer = readFileSync(file);
  expect(buffer.toString("ascii", 0, 4)).toBe("glTF");
  const json = JSON.parse(buffer.toString("utf8", 20, 20 + buffer.readUInt32LE(12))) as GltfJson;
  return { bytes: buffer.length, json };
}

describe.each(Object.entries(ROUTES))("%s hero models", (route, sizes) => {
  const dir = path.join(MODELS, route);
  const files = readdirSync(dir).map((name) => ({ name, ...readGlb(path.join(dir, name)) }));

  it("ships only budgeted files, within 1.2 MB for the route", () => {
    expect(files.map((f) => f.name).sort()).toEqual(Object.keys(sizes).sort());
    expect(files.reduce((sum, f) => sum + f.bytes, 0)).toBeLessThanOrEqual(1.2 * 1024 * 1024);
  });

  it.each(files)("$name is compressed, light and in metres", ({ name, bytes, json }) => {
    expect(bytes).toBeLessThanOrEqual(600 * 1024);
    expect(json.extensionsUsed).toContain("KHR_draco_mesh_compression");
    for (const image of json.images ?? []) expect(image.mimeType).toBe("image/webp");
    const primitives = json.meshes.flatMap((m) => m.primitives);
    const triangles = primitives.reduce((sum, p) => sum + json.accessors[p.indices].count / 3, 0);
    expect(triangles).toBeLessThanOrEqual(60_000);
    for (const p of primitives) {
      const { min, max } = json.accessors[p.attributes.POSITION];
      for (let axis = 0; axis < 3; axis++) expect(max![axis] - min![axis]).toBeLessThanOrEqual(sizes[name]);
    }
    for (const node of json.nodes) expect(node.scale ?? [1, 1, 1]).toEqual([1, 1, 1]);
  });
});

describe("releaseHeroMeshes", () => {
  it("disposes every geometry and texture", () => {
    const map = new THREE.Texture();
    const normalMap = new THREE.Texture();
    const geometry = new THREE.BufferGeometry();
    const disposed = vi.fn();
    for (const target of [map, normalMap]) target.addEventListener("dispose", disposed);
    geometry.addEventListener("dispose", disposed);
    releaseHeroMeshes({ part: new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map, normalMap })) });
    expect(disposed).toHaveBeenCalledTimes(3);
  });
});
