// Layout of the Join gate. The ironwork itself is modelled in Blender to these dimensions:
// scripts/blender/join_gate.py -> public/models/join/gate.glb.

/** Width of one leaf, hinge to meeting stile. */
export const LEAF_WIDTH = 3.3;
/** World y of a leaf's local origin (bottom of the leaf sits just above the threshold). */
export const LEAF_BASE_Y = 0.1;
/** Fixed overthrow above the opening (world space): the main arch carries the cast letters. */
export const ARCH = { centerY: 1.4, outer: 5.2, inner: 4.72, transomY: 5.15 } as const;
/** Name board on the transom (world space). */
export const PLAQUE = { y: 5.15, width: 4.8, height: 0.56, front: 0.112 } as const;
