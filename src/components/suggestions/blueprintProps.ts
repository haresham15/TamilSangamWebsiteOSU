// Where the drafting-table props stand. The props are modelled in Blender, each in its own
// frame here: scripts/blender/suggestions_desk.py -> public/models/suggestions/desk.glb.
import type { ContactSpot } from "@/gl/art/ContactShadow";

type Vec3 = [number, number, number];

interface Placement {
  position: Vec3;
  yaw: number;
  /** Uniform scale for the whole prop. */
  scale?: number;
}

export interface PropLayout {
  coin: Placement;
  compass: Placement;
  scrolls: Placement;
  pencil: Placement;
  ruler: Placement;
}

export const PROP_LAYOUT: PropLayout = {
  // The coin marks the junction of the main feeder and the South Gate branch (PRD §2.1),
  // moved 1.8 m south of the PRD's [3.6, 4.4], which lies under the east stand.
  coin: { position: [3.6, 0.014, 6.2], yaw: 0.42, scale: 1.5 },
  // Foreground, on the west margin of the sheet, legs reaching west.
  compass: { position: [-7.6, 0, 6.4], yaw: -Math.PI / 2 - 0.25, scale: 1.5 },
  scrolls: { position: [9.4, 0, -3.6], yaw: 0.62 },
  pencil: { position: [7.6, 0, 3.4], yaw: 0.28 },
  ruler: { position: [7.4, 0, 0.6], yaw: -0.12 },
};

/** Soft contact shadows under each prop (one instanced draw). */
export function propContactSpots(layout: PropLayout = PROP_LAYOUT): ContactSpot[] {
  return [
    { position: [layout.coin.position[0], layout.coin.position[1], layout.coin.position[2]], size: [1.35 * (layout.coin.scale ?? 1), 1.35 * (layout.coin.scale ?? 1)], opacity: 0.7 },
    {
      // The legs run 2.6 m along the compass's local +z from the hinge.
      position: [
        layout.compass.position[0] + Math.sin(layout.compass.yaw) * 1.3 * (layout.compass.scale ?? 1),
        0,
        layout.compass.position[2] + Math.cos(layout.compass.yaw) * 1.3 * (layout.compass.scale ?? 1),
      ],
      size: [1.1 * (layout.compass.scale ?? 1), 3.0 * (layout.compass.scale ?? 1)],
      rotation: layout.compass.yaw,
      opacity: 0.55,
    },
    { position: [layout.scrolls.position[0] + 0.15, 0, layout.scrolls.position[2] + 0.2], size: [4.8, 1.5], rotation: layout.scrolls.yaw, opacity: 0.75 },
    { position: [layout.pencil.position[0], 0, layout.pencil.position[2]], size: [0.32, 2.9], rotation: layout.pencil.yaw, opacity: 0.6 },
    { position: [layout.ruler.position[0], 0, layout.ruler.position[2]], size: [0.6, 4.2], rotation: layout.ruler.yaw, opacity: 0.6 },
  ];
}
