// Gopuram ascent set for the About hero: five tala gateways on stepped granite terraces,
// a stacked gopuram tower in the haze beyond, and the bronze Brahma Mudi medallion that
// hangs in each doorway. Pure geometry/layout (no React, no GPU uploads): every builder
// returns a BufferGeometry the caller owns, memoises and disposes.
import * as THREE from "three";
import { chamferedBox, roundedBox, latheProfile, mergeParts, seeded, type Part, type Vec3, type Transform } from "@/gl/art/geometry";

// ---------------------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------------------
export const TALA_COUNT = 5;
export const TALA_SPACING = 20;
export const TALA_RISE = 2.4;
/** Door opening of a tala gateway (local units, base at the terrace top). */
export const OPENING_HALF = 4.6;
export const OPENING_HEIGHT = 10.6;
const MODULE_HALF = 8.2;
const MODULE_DEPTH = 3.2;
/** Brahma Mudi medallion hangs in the upper doorway, above the processional path. */
export const RING_HEIGHT = 6.9;
export const RING_SCALE = 0.55;
/** Platform i spans z ∈ [zi − PLATFORM_BACK, zi + PLATFORM_FRONT]; stairs fill the gap. */
const PLATFORM_FRONT = 7;
const PLATFORM_BACK = 9;
const STAIR_RUN = TALA_SPACING - PLATFORM_FRONT - PLATFORM_BACK; // 4 m
const STEPS = 8;
/** Distant tower that the gateways lead to. */
export const TOWER_Z = -150;
const TOWER_BASE_SCALE = 1.4;
export const TOWER_TIERS = 7;

export const talaZ = (i: number) => -i * TALA_SPACING;

export function visiblePortalCount(cameraZ: number) {
  return Math.max(1, TALA_COUNT - Math.max(0, Math.floor(-cameraZ / TALA_SPACING)));
}
export const talaY = (i: number) => i * TALA_RISE;
const TOWER_BASE_Y = talaY(TALA_COUNT - 1);

/** Terrace walking height under world z (stairs interpolated linearly). */
export function terraceHeight(z: number) {
  for (let i = 0; i < TALA_COUNT; i++) {
    const zi = talaZ(i);
    if (z >= zi - PLATFORM_BACK) return talaY(i);
    if (i < TALA_COUNT - 1 && z >= zi - PLATFORM_BACK - STAIR_RUN) {
      return THREE.MathUtils.lerp(talaY(i), talaY(i + 1), (zi - PLATFORM_BACK - z) / STAIR_RUN);
    }
  }
  return talaY(TALA_COUNT - 1);
}

const smootherstep = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** Card ranges in GopuramZScroll: chapter k is shown for p ∈ [0.16k, 0.16k + 0.16]. */
export const CHAPTER_SPAN = 0.16;

/**
 * Scroll → camera beat. `pos` is the tala the camera is held in front of (fractional while
 * travelling); the camera holds for ±33% of a chapter around each chapter's centre and
 * travels (eased) through the doorway in between. `exit` ramps 0 → 1 over p 0.80 → 1.
 */
export function cameraBeat(p: number) {
  const c = clamp01(p / CHAPTER_SPAN / TALA_COUNT) * TALA_COUNT - 0.5;
  let pos: number;
  if (c <= 0) pos = 0;
  else if (c >= TALA_COUNT - 1) pos = TALA_COUNT - 1;
  else {
    const k = Math.floor(c);
    pos = k + smootherstep(clamp01((c - k - 0.33) / 0.34));
  }
  return { pos, exit: smootherstep(clamp01((p - 0.8) / 0.2)) };
}

/** The medallion pattern on terrace `tala`: 1 while the camera holds there, 0 as it moves on. */
export function patternBeat(p: number) {
  const { pos, exit } = cameraBeat(p);
  const tala = Math.round(pos);
  return { tala, level: (1 - smootherstep(clamp01(Math.abs(pos - tala) / 0.45))) * (1 - clamp01(exit * 3)) };
}

/** Gateway transforms: slight taper as the procession climbs; seeded yaw jitter. */
export function portalTransforms(): Transform[] {
  const rand = seeded(11);
  return Array.from({ length: TALA_COUNT }, (_, i) => ({
    position: [0, talaY(i), talaZ(i)] as Vec3,
    rotation: [0, (rand() - 0.5) * 0.012, 0] as Vec3,
    scale: 1 - i * 0.03,
  }));
}

/** Stacked tiers of the distant gopuram (same module, recessed and shrinking). */
export function towerTransforms(tiers = TOWER_TIERS) {
  const out: Transform[] = [];
  let y = TOWER_BASE_Y;
  let z = TOWER_Z;
  let s = TOWER_BASE_SCALE;
  for (let k = 0; k < tiers; k++) {
    out.push({ position: [0, y, z], scale: [s, s * (k === 0 ? 1 : 0.82), s] });
    y += (k === 0 ? 12.95 : 12.95 * 0.82) * s;
    z -= 0.9 * s;
    s *= 0.85;
  }
  return { tiers: out, crown: { position: [0, y, z] as Vec3, scale: s * 1.08 } };
}

/** The last gateway carries a crown so the climb ends under a real gopuram top. */
export function crownTransforms(tiers = TOWER_TIERS): Transform[] {
  const last = portalTransforms()[TALA_COUNT - 1];
  const ls = last.scale as number;
  const { crown } = towerTransforms(tiers);
  return [
    { position: [last.position[0], last.position[1] + 12.95 * ls, last.position[2] - 0.6], scale: ls * 0.92 },
    crown,
  ];
}

// ---------------------------------------------------------------------------------------
// Profiles and ornaments
// ---------------------------------------------------------------------------------------

/** Kalasam: the gilt pot finial. Base at y = 0, 1 m tall. */
export function kalasamGeometry(radialSegments = 16) {
  return latheProfile(
    [
      [0.3, 0], [0.34, 0.06], [0.22, 0.13], [0.36, 0.28], [0.42, 0.44], [0.34, 0.6],
      [0.14, 0.68], [0.17, 0.74], [0.08, 0.8], [0.06, 0.92], [0.0, 1.0],
    ],
    { radialSegments, smooth: true, samples: 28 }
  );
}

// The gateway module, crown and medallion are modelled in Blender: scripts/blender/about_*.py.
// These are the crown's ridge sockets, which the kalasams stand in.
export const CROWN_KALASAMS = 7;
const CROWN_LEN = 12.4;
const CROWN_R = 2.3;
const CROWN_RIDGE_Y = 1.6 + CROWN_R;

/** Kalasam placements in crown space (local units, base on the ridge). */
export function crownKalasamOffsets(): Vec3[] {
  return Array.from({ length: CROWN_KALASAMS }, (_, i) => [
    -CROWN_LEN / 2 + 0.9 + (i * (CROWN_LEN - 1.8)) / (CROWN_KALASAMS - 1),
    CROWN_RIDGE_Y + 0.16,
    0,
  ] as Vec3);
}

/** World transforms for every kalasam (crowns × ridge sockets). */
export function kalasamTransforms(tiers = TOWER_TIERS): Transform[] {
  const out: Transform[] = [];
  for (const crown of crownTransforms(tiers)) {
    const cs = crown.scale as number;
    crownKalasamOffsets().forEach(([x, y, z], i) => {
      const h = i === (CROWN_KALASAMS - 1) / 2 ? 1.25 : 1.0;
      out.push({ position: [crown.position[0] + x * cs, crown.position[1] + y * cs, crown.position[2] + z * cs], scale: [cs * 0.9, cs * 1.35 * h, cs * 0.9] });
    });
  }
  return out;
}

// ---------------------------------------------------------------------------------------
// Granite terraces, stairs, prakara walls and the tower's plinth/core (one draw).
// ---------------------------------------------------------------------------------------
export function buildStoneworks(tiers = TOWER_TIERS) {
  const parts: Part[] = [];
  const add = (geometry: THREE.BufferGeometry, position: Vec3, rotation?: Vec3) => parts.push({ geometry, position, rotation });
  const BASE = -8;
  const HALF = 36;

  for (let i = 0; i < TALA_COUNT; i++) {
    const zi = talaZ(i);
    const yi = talaY(i);
    const front = i === 0 ? 60 : zi + PLATFORM_FRONT;
    const back = i === TALA_COUNT - 1 ? zi - 50 : zi - PLATFORM_BACK;
    const depth = front - back;
    // Platform mass (top surface left as a margin around the paved path).
    add(chamferedBox(HALF * 2, yi - BASE, depth, 0.06), [0, (yi + BASE) / 2 - 0.02, (front + back) / 2]);
    if (i > 0) {
      // Moulded riser either side of the stair: coping lip and a mid band.
      for (const s of [-1, 1]) {
        const cx = s * (5.6 + (HALF - 5.6) / 2);
        add(chamferedBox(HALF - 5.6, 0.22, 0.5, 0.04), [cx, yi - 0.11, front + 0.12]);
        add(roundedBox(HALF - 5.6, 0.36, 0.34, 0.15, 2), [cx, yi - 1.2, front + 0.08]);
      }
    }
    // Prakara (enclosure) walls running out from the gateway.
    const wallZ = zi - MODULE_DEPTH / 2;
    for (const s of [-1, 1]) {
      const len = HALF - MODULE_HALF;
      const cx = s * (MODULE_HALF + len / 2);
      add(chamferedBox(len, 0.6, 2.4, 0.05), [cx, yi + 0.3, wallZ]);
      add(chamferedBox(len, 6.0, 1.9, 0.05), [cx, yi + 3.6, wallZ]);
      add(roundedBox(len, 0.4, 2.3, 0.16, 2), [cx, yi + 6.75, wallZ]);
      add(chamferedBox(len, 0.3, 2.0, 0.04), [cx, yi + 7.1, wallZ]);
      // Pilaster rhythm on the wall face.
      for (let x = MODULE_HALF + 2.4; x < HALF - 1; x += 3.6) {
        add(chamferedBox(0.4, 5.8, 0.22, 0.03), [s * x, yi + 3.6, wallZ + 1.0]);
      }
    }
    // Stair up to the next terrace, with sloped parapets.
    if (i < TALA_COUNT - 1) {
      const z0 = back;
      const tread = STAIR_RUN / STEPS;
      const rise = TALA_RISE / STEPS;
      for (let k = 0; k < STEPS; k++) {
        const top = yi + rise * (k + 1);
        add(chamferedBox(10.2, top - yi + 0.2, tread + 0.04, 0.02), [0, (top + yi - 0.2) / 2, z0 - tread * (k + 0.5)]);
      }
      const slope = Math.atan2(TALA_RISE, STAIR_RUN);
      const run = Math.hypot(TALA_RISE, STAIR_RUN);
      for (const s of [-1, 1]) {
        add(roundedBox(0.7, 0.9, run + 0.6, 0.12, 2), [s * 5.45, yi + TALA_RISE / 2 + 0.55, z0 - STAIR_RUN / 2], [slope, 0, 0]);
        add(chamferedBox(0.9, 1.6, 0.9, 0.04), [s * 5.45, yi + 0.8, z0 + 0.25]);
      }
    }
  }

  // Tower plinth and the dark core that fills the stacked tiers.
  const { tiers: t } = towerTransforms(tiers);
  add(chamferedBox(40, 3.0, 20, 0.08), [0, TOWER_BASE_Y + 1.5 - 3.0, TOWER_Z - 3.0]);
  const top = t[t.length - 1];
  const topY = top.position[1] + 5; // stays inside the top tier, under the crown
  const h = topY - TOWER_BASE_Y;
  const core = new THREE.CylinderGeometry(4.6, 15.5, h, 4, 1, false, Math.PI / 4);
  core.scale(1, 1, 0.45);
  add(core, [0, TOWER_BASE_Y + h / 2, TOWER_Z - 7.5]);

  return mergeParts(parts);
}

// ---------------------------------------------------------------------------------------
// Brahma Mudi medallion (bronze): prabha ring with flame tongues + the Sikku Kolam knot.
// ---------------------------------------------------------------------------------------

/** PRD §3.1 parametric Brahma Mudi knot (R0 3.0, A 0.25, p 3, q 8, δ 0.45). */
export class KolamKnotCurve extends THREE.Curve<THREE.Vector3> {
  constructor(public radius = 3.0, public amplitude = 0.25, public p = 3, public q = 8, public depth = 0.45) {
    super();
  }
  getPoint(t: number, target = new THREE.Vector3()) {
    const u = t * this.p * Math.PI * 2;
    const qu = (this.q / this.p) * u;
    const r = this.radius * (1 + this.amplitude * Math.cos(qu));
    return target.set(r * Math.cos(u), r * Math.sin(u), this.depth * Math.sin(qu));
  }
}

/** Lamp-lit doorways up the distant tower, one just inside each tier. */
export function towerLampTransforms(tiers = TOWER_TIERS): Transform[] {
  return towerTransforms(tiers).tiers.map((t) => {
    const [x, y, z] = t.position;
    const [sx, sy, sz] = t.scale as Vec3;
    return { position: [x, y + 3.6 * sy, z - 0.9 * sz] as Vec3, scale: [OPENING_HALF * 2 * sx, 7.2 * sy, 1] as Vec3 };
  });
}

/** Ring placements in world space (frame is static; the knot spins inside it). */
export function ringTransforms(): Transform[] {
  return portalTransforms().map((t) => {
    const s = t.scale as number;
    return { position: [t.position[0], t.position[1] + RING_HEIGHT * s, t.position[2] - 0.2] as Vec3, scale: RING_SCALE * s };
  });
}

/** GPU bytes held by a geometry's attributes and index. */
export function geometryBytes(g: THREE.BufferGeometry) {
  let bytes = g.index ? g.index.array.byteLength : 0;
  for (const name of Object.keys(g.attributes)) bytes += (g.attributes[name].array as ArrayBufferView).byteLength;
  return bytes;
}

// ---------------------------------------------------------------------------------------
// Paving (instanced) and the bake cache
// ---------------------------------------------------------------------------------------

const SLAB_H = 0.08;
/** One dressed paving slab; instanced along the processional path. */
export function slabGeometry() {
  return chamferedBox(1.94, SLAB_H, 1.94, 0.025);
}

/** Slabs on each terrace's paved path, slightly uneven in height and placement. */
export function pavingTransforms(): Transform[] {
  const rand = seeded(5);
  const out: Transform[] = [];
  for (let i = 0; i < TALA_COUNT; i++) {
    const zi = talaZ(i);
    const yi = talaY(i);
    const front = i === 0 ? 30 : zi + PLATFORM_FRONT;
    const back = Math.max(zi - PLATFORM_BACK, zi - 14);
    for (let z = front - 1; z > back + 0.5; z -= 2) {
      for (let x = -5; x <= 5; x += 2) {
        const h = 0.06 + rand() * 0.025;
        out.push({ position: [x + (rand() - 0.5) * 0.02, yi + h / 2, z], rotation: [0, (rand() - 0.5) * 0.01, 0], scale: [1, h / SLAB_H, 1] });
      }
    }
  }
  return out;
}

interface GeometrySnapshot {
  index: Uint16Array | Uint32Array | null;
  attributes: { name: string; array: Float32Array; itemSize: number }[];
}
// Plain typed arrays (not GPU objects): the expensive merge + AO bake runs once per page
// load; later mounts (route round trips) wrap the same arrays in fresh geometries.
const bakeCache = new Map<string, GeometrySnapshot>();

export const hasCachedGeometry = (key: string) => bakeCache.has(key);

export function cachedGeometry(key: string, build: () => THREE.BufferGeometry) {
  let snap = bakeCache.get(key);
  if (!snap) {
    const built = build();
    snap = {
      index: built.index ? (built.index.array as Uint16Array | Uint32Array) : null,
      attributes: Object.keys(built.attributes).map((name) => {
        const a = built.attributes[name] as THREE.BufferAttribute;
        return { name, array: a.array as Float32Array, itemSize: a.itemSize };
      }),
    };
    bakeCache.set(key, snap);
    built.dispose();
  }
  const g = new THREE.BufferGeometry();
  for (const a of snap.attributes) g.setAttribute(a.name, new THREE.BufferAttribute(a.array, a.itemSize));
  if (snap.index) g.setIndex(new THREE.BufferAttribute(snap.index, 1));
  g.computeBoundingSphere();
  return g;
}
